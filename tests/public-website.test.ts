import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import test from "node:test";
import { Timestamp } from "firebase-admin/firestore";
import { WebsiteTemplate } from "../src/components/website/website-template";
import {
  createPublicWebsiteDTO,
  PublicWebsiteNotFound,
} from "../src/lib/website/service-core";
import {
  createPublicWebsiteMetadata,
  validateAppBaseUrl,
} from "../src/lib/website/public-metadata";
import type { PublishedWebsite } from "../src/lib/website/types";

function publishedWebsite(): PublishedWebsite {
  return {
    schemaVersion: 1,
    version: 3,
    publishedAt: Timestamp.fromDate(new Date("2026-01-01T00:00:00.000Z")),
    templateId: "local-service-v1",
    publicProfile: {
      businessName: "Harbor Repair",
      description: "Published profile description.",
      category: "Home services",
      contactEmail: "private-email@example.test",
      contactPhone: "555-0101",
      address: "55 Private Road",
      visibility: {
        showEmail: false,
        showPhone: false,
        showAddress: false,
      },
    },
    content: {
      headline: "Reliable home repairs",
      introduction: "Quality repairs for your home.",
      themePresetId: "warm-professional-v1",
      sections: { about: false, contact: true },
    },
  };
}

test("public DTO removes hidden contact values before template rendering", () => {
  for (const templateId of [
    "local-service-v1",
    "modern-professional-v1",
    "classic-trade-v1",
  ] as const) {
    const config = publishedWebsite();
    config.templateId = templateId;
    config.publicProfile.description =
      "Private details: private-email@example.test, 555-0101, 55 Private Road.";
    config.content.introduction =
      "Please contact private-email@example.test at 555-0101, 55 Private Road.";
    config.content.sections.about = true;
    const website = createPublicWebsiteDTO("harbor-repair", config);
    const serialized = JSON.stringify(website);
    const html = renderToStaticMarkup(
      createElement(WebsiteTemplate, {
        configuration: website.configuration,
      }),
    );

    for (const hiddenValue of [
      "private-email@example.test",
      "555-0101",
      "55 Private Road",
    ]) {
      assert.equal(serialized.includes(hiddenValue), false);
      assert.equal(html.includes(hiddenValue), false);
    }
    assert.equal(html.includes("id=\"contact\""), false);
  }
});

test("public DTO independently includes only enabled non-empty contact values", () => {
  const cases = [
    { key: "showEmail", visible: "private-email@example.test" },
    { key: "showPhone", visible: "555-0101" },
    { key: "showAddress", visible: "55 Private Road" },
  ] as const;

  for (const { key, visible } of cases) {
    const config = publishedWebsite();
    config.publicProfile.visibility[key] = true;
    const website = createPublicWebsiteDTO("harbor-repair", config);
    const html = renderToStaticMarkup(
      createElement(WebsiteTemplate, {
        configuration: website.configuration,
      }),
    );

    assert.equal(html.includes(visible), true);
    assert.equal(html.includes("id=\"contact\""), true);
    for (const hidden of [
      "private-email@example.test",
      "555-0101",
      "55 Private Road",
    ]) {
      if (hidden !== visible) assert.equal(html.includes(hidden), false);
    }
  }

  const emptyPhone = publishedWebsite();
  emptyPhone.publicProfile.contactPhone = "   ";
  emptyPhone.publicProfile.visibility.showPhone = true;
  const emptyPhoneWebsite = createPublicWebsiteDTO("harbor-repair", emptyPhone);
  assert.equal(emptyPhoneWebsite.configuration.publicProfile.contactPhone, null);
  assert.equal(emptyPhoneWebsite.configuration.publicProfile.visibility.showPhone, false);
});

test("public metadata uses published content and validated configured origin", () => {
  const website = createPublicWebsiteDTO("harbor-repair", publishedWebsite());
  const metadata = createPublicWebsiteMetadata(
    website,
    validateAppBaseUrl("https://bizflow.example.test", true),
  );

  assert.deepEqual(metadata.alternates, {
    canonical: "https://bizflow.example.test/b/harbor-repair",
  });
  assert.deepEqual(metadata.title, {
    absolute: "Harbor Repair | Reliable home repairs",
  });
  assert.equal(metadata.description, "Quality repairs for your home.");
  assert.equal(JSON.stringify(metadata).includes("private-email@example.test"), false);
  assert.equal(JSON.stringify(metadata).includes("555-0101"), false);
  assert.equal(JSON.stringify(metadata).includes("55 Private Road"), false);
});

test("APP_BASE_URL rejects unsafe or non-origin values", () => {
  for (const value of [
    undefined,
    "",
    "https://user:pass@example.test",
    "https://example.test/path",
    "https://example.test?host=evil",
    "https://example.test#fragment",
  ]) {
    assert.throws(() => validateAppBaseUrl(value, false));
  }
  assert.throws(() => validateAppBaseUrl("http://example.test", true));
  assert.equal(
    validateAppBaseUrl("https://example.test", true).origin,
    "https://example.test",
  );
  assert.equal(
    validateAppBaseUrl("http://localhost:3000", false).origin,
    "http://localhost:3000",
  );
});

test("public not-found error is distinguishable from storage failures", () => {
  const error = new PublicWebsiteNotFound();
  assert.equal(error.name, "PublicWebsiteNotFound");
});

test("short or ambiguous hidden contacts preserve legitimate words and suppress standalone tokens", () => {
  for (const shortValue of ["St", "1", "Main"]) {
    const preserved = publishedWebsite();
    preserved.publicProfile.address = shortValue;
    preserved.publicProfile.contactPhone = "1";
    preserved.publicProfile.businessName = "Mainland 1st Street Repairs";
    preserved.content.headline = "Fast 1st-class Mainland service";
    preserved.content.introduction = "Trusted repairs on Mainline Street.";

    const dto = createPublicWebsiteDTO("harbor-repair", preserved);
    assert.equal(dto.configuration.publicProfile.address, "");
    assert.equal(dto.configuration.publicProfile.contactPhone, null);
    assert.equal(
      dto.configuration.publicProfile.businessName,
      "Mainland 1st Street Repairs",
    );
    assert.equal(
      dto.configuration.content.headline,
      "Fast 1st-class Mainland service",
    );
    assert.equal(
      dto.configuration.content.introduction,
      "Trusted repairs on Mainline Street.",
    );

    const standalone = publishedWebsite();
    standalone.publicProfile.address = shortValue;
    standalone.content.introduction = `Visit us at ${shortValue} today.`;
    const suppressedDto = createPublicWebsiteDTO("harbor-repair", standalone);
    assert.equal(suppressedDto.configuration.content.introduction, "");

    const metadata = createPublicWebsiteMetadata(
      suppressedDto,
      validateAppBaseUrl("https://bizflow.example.test", true),
    );
    assert.equal(metadata.description, "Published profile description.");
    const html = renderToStaticMarkup(
      createElement(WebsiteTemplate, {
        configuration: suppressedDto.configuration,
      }),
    );
    assert.equal(html.includes(`Visit us at ${shortValue} today.`), false);
  }
});

test("templates include main landmark, fullHeight option, and responsive section grid", () => {
  for (const templateId of [
    "local-service-v1",
    "modern-professional-v1",
    "classic-trade-v1",
  ] as const) {
    const singleSection = publishedWebsite();
    singleSection.templateId = templateId;
    singleSection.publicProfile.visibility.showEmail = true;
    singleSection.content.sections = { about: false, contact: true };

    const singleHtml = renderToStaticMarkup(
      createElement(WebsiteTemplate, {
        configuration: singleSection,
        fullHeight: true,
      }),
    );
    assert.equal(singleHtml.includes("<main"), true);
    assert.equal(singleHtml.includes("min-h-screen"), true);
    assert.equal(singleHtml.includes("md:grid-cols-2"), false);

    const bothSections = publishedWebsite();
    bothSections.templateId = templateId;
    bothSections.publicProfile.visibility.showEmail = true;
    bothSections.content.sections = { about: true, contact: true };
    const bothHtml = renderToStaticMarkup(
      createElement(WebsiteTemplate, { configuration: bothSections }),
    );
    assert.equal(bothHtml.includes("min-h-[32rem]"), true);
    assert.equal(bothHtml.includes("md:grid-cols-2"), true);

    const noSections = publishedWebsite();
    noSections.templateId = templateId;
    noSections.content.sections = { about: false, contact: false };
    const noneHtml = renderToStaticMarkup(
      createElement(WebsiteTemplate, { configuration: noSections }),
    );
    assert.equal(noneHtml.includes("md:grid-cols-2"), false);
    assert.equal(noneHtml.includes("id=\"contact\""), false);
    assert.equal(noneHtml.includes("website-about-heading"), false);
  }
});

test("hidden phone numbers redact equivalent formats while preserving unrelated numbers", () => {
  const variants = [
    "555-010-1234",
    "555.010.1234",
    "555 010 1234",
    "5550101234",
    "(555) 010-1234",
  ];

  for (const variant of variants) {
    const config = publishedWebsite();
    config.publicProfile.contactPhone = "(555) 010-1234";
    config.content.headline = `Since 2026 call ${variant}`;
    config.content.introduction = `Serving 90210 and order 55501012349; reach us at ${variant}.`;
    config.publicProfile.description = `Code ID5550101234, desk ${variant}.`;

    const dto = createPublicWebsiteDTO("harbor-repair", config);
    assert.equal(dto.configuration.publicProfile.contactPhone, null);
    assert.equal(dto.configuration.content.headline.includes(variant), false);
    assert.equal(dto.configuration.content.headline.includes("2026"), true);
    assert.equal(
      dto.configuration.content.introduction.includes(`reach us at ${variant}`),
      false,
    );
    assert.equal(dto.configuration.content.introduction.includes("90210"), true);
    assert.equal(
      dto.configuration.content.introduction.includes("55501012349"),
      true,
    );
    assert.equal(
      dto.configuration.publicProfile.description.includes("ID5550101234"),
      true,
    );
    assert.equal(
      dto.configuration.publicProfile.description.includes(`desk ${variant}`),
      false,
    );

    const metadata = createPublicWebsiteMetadata(
      dto,
      validateAppBaseUrl("https://bizflow.example.test", true),
    );
    const serializedMetadata = JSON.stringify(metadata);
    assert.equal(serializedMetadata.includes(`reach us at ${variant}`), false);
    assert.equal(serializedMetadata.includes("2026"), true);

    const html = renderToStaticMarkup(
      createElement(WebsiteTemplate, { configuration: dto.configuration }),
    );
    assert.equal(html.includes(`reach us at ${variant}`), false);
    assert.equal(html.includes("55501012349"), true);
  }
});

test("short hidden phone values preserve unrelated text, suppress standalone tokens, and respect visibility", () => {
  for (const shortPhone of ["1", "911", "1234"]) {
    const preserved = publishedWebsite();
    preserved.publicProfile.contactPhone = shortPhone;
    preserved.content.headline = "1st choice since 2026";
    preserved.content.introduction = "Reference 12345 and 9110 support.";
    const preservedDto = createPublicWebsiteDTO("harbor-repair", preserved);
    assert.equal(preservedDto.configuration.publicProfile.contactPhone, null);
    assert.equal(preservedDto.configuration.content.headline, "1st choice since 2026");
    assert.equal(
      preservedDto.configuration.content.introduction,
      "Reference 12345 and 9110 support.",
    );

    const standalone = publishedWebsite();
    standalone.publicProfile.contactPhone = shortPhone;
    standalone.content.introduction = `Dial ${shortPhone} for urgent help.`;
    const suppressedDto = createPublicWebsiteDTO("harbor-repair", standalone);
    assert.equal(suppressedDto.configuration.content.introduction, "");
  }

  const visible = publishedWebsite();
  visible.publicProfile.contactPhone = "(555) 010-1234";
  visible.publicProfile.visibility.showPhone = true;
  visible.content.introduction = "Call 555-010-1234 anytime.";
  const visibleDto = createPublicWebsiteDTO("harbor-repair", visible);
  assert.equal(visibleDto.configuration.publicProfile.contactPhone, "(555) 010-1234");
  assert.equal(visibleDto.configuration.content.introduction, "Call 555-010-1234 anytime.");
  const html = renderToStaticMarkup(
    createElement(WebsiteTemplate, { configuration: visibleDto.configuration }),
  );
  assert.equal(html.includes("(555) 010-1234"), true);
  assert.equal(html.includes("555-010-1234"), true);
});

test("international hidden phone numbers redact equivalent formats conservatively", () => {
  const usVariants = [
    "+1 555-010-1234",
    "1-555-010-1234",
    "+15550101234",
    "1.555.010.1234",
  ];
  for (const variant of usVariants) {
    const config = publishedWebsite();
    config.publicProfile.contactPhone = "+1 (555) 010-1234";
    config.content.headline = `Since 2026 call ${variant}`;
    config.content.introduction = `Order 155501012349 and ID15550101234; call ${variant}.`;

    const dto = createPublicWebsiteDTO("harbor-repair", config);
    assert.equal(dto.configuration.publicProfile.contactPhone, null);
    assert.equal(dto.configuration.content.headline.includes(variant), false);
    assert.equal(dto.configuration.content.headline.includes("2026"), true);
    assert.equal(
      dto.configuration.content.introduction.includes(`call ${variant}`),
      false,
    );
    assert.equal(
      dto.configuration.content.introduction.includes("155501012349"),
      true,
    );
    assert.equal(
      dto.configuration.content.introduction.includes("ID15550101234"),
      true,
    );
  }

  const ukVariants = [
    "+44-20-7946-0958",
    "+442079460958",
    "44 20 7946 0958",
    "+44 (20) 7946-0958",
  ];
  for (const variant of ukVariants) {
    const config = publishedWebsite();
    config.publicProfile.contactPhone = "+44 20 7946 0958";
    config.content.introduction = `Ref 4420794609580; reach us at ${variant}.`;

    const dto = createPublicWebsiteDTO("harbor-repair", config);
    assert.equal(dto.configuration.publicProfile.contactPhone, null);
    assert.equal(
      dto.configuration.content.introduction.includes(`at ${variant}`),
      false,
    );
    assert.equal(
      dto.configuration.content.introduction.includes("4420794609580"),
      true,
    );
  }

  // Conservative limitation: without country-code parsing, a stored international
  // number does not strip arbitrary leading digits to match a shorter national format.
  const nationalOnly = publishedWebsite();
  nationalOnly.publicProfile.contactPhone = "+1 (555) 010-1234";
  nationalOnly.content.introduction = "Local desk 555-010-1234.";
  const nationalDto = createPublicWebsiteDTO("harbor-repair", nationalOnly);
  assert.equal(nationalDto.configuration.publicProfile.contactPhone, null);
  assert.equal(
    nationalDto.configuration.content.introduction,
    "Local desk 555-010-1234.",
  );
});
