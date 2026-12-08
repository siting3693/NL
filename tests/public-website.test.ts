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
