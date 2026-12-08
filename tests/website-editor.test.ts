import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  createWebsiteEditorConfiguration,
  parsePublishedWebsiteResponse,
  synchronizeWebsiteProfile,
} from "../src/lib/website/editor-state";
import { WebsiteTemplate } from "../src/components/website/website-template";
import { createWebsiteHistoryRefreshHandlers } from "../src/lib/website/history-navigation";
import type {
  WebsiteConfiguration,
  WebsiteEditorData,
} from "../src/lib/website/types";

function profile(overrides: Partial<WebsiteEditorData["currentBusinessProfile"]> = {}) {
  return {
    businessName: "Harbor Repair",
    description: "Repairs for local homes.",
    category: "Home services",
    contactEmail: "contact@example.com",
    contactPhone: null,
    address: "10 Main Street",
    timezone: "UTC",
    ...overrides,
  };
}

function editorData(
  overrides: Partial<WebsiteEditorData> = {},
): WebsiteEditorData {
  return {
    publishedWebsite: null,
    currentBusinessProfile: profile(),
    ...overrides,
  };
}

function configuration(
  overrides: Partial<WebsiteConfiguration> = {},
): WebsiteConfiguration {
  return {
    templateId: "local-service-v1",
    publicProfile: {
      businessName: "Harbor Repair",
      description: "Private profile description.",
      category: "Home services",
      contactEmail: "contact@example.com",
      contactPhone: "555-0100",
      address: "10 Main Street",
      visibility: {
        showEmail: false,
        showPhone: false,
        showAddress: false,
      },
    },
    content: {
      headline: "Repair with care",
      introduction: "Reliable local repairs.",
      themePresetId: "warm-professional-v1",
      sections: { about: false, contact: true },
    },
    ...overrides,
  };
}

test("new editor state uses approved profile-derived defaults", () => {
  const initial = createWebsiteEditorConfiguration(editorData());

  assert.equal(initial.templateId, "local-service-v1");
  assert.equal(initial.publicProfile.businessName, "Harbor Repair");
  assert.equal(initial.content.headline, "Harbor Repair");
  assert.equal(initial.content.introduction, "Repairs for local homes.");
  assert.equal(initial.content.themePresetId, "warm-professional-v1");
  assert.deepEqual(initial.content.sections, { about: false, contact: true });
  assert.deepEqual(initial.publicProfile.visibility, {
    showEmail: false,
    showPhone: false,
    showAddress: false,
  });
});

test("profile synchronization changes only the six profile fields", () => {
  const current = configuration({
    templateId: "classic-trade-v1",
    publicProfile: {
      ...configuration().publicProfile,
      businessName: "Unsaved website name",
      visibility: {
        showEmail: true,
        showPhone: false,
        showAddress: true,
      },
    },
    content: {
      headline: "Unsaved headline",
      introduction: "Unsaved introduction",
      themePresetId: "navy-gold-v1",
      sections: { about: true, contact: false },
    },
  });
  const synchronized = synchronizeWebsiteProfile(
    current,
    profile({
      businessName: "Latest business name",
      description: "Latest business description",
      category: "Latest category",
      contactEmail: "latest@example.com",
      contactPhone: "555-0199",
      address: "25 Market Street",
    }),
  );

  assert.deepEqual(
    {
      businessName: synchronized.publicProfile.businessName,
      description: synchronized.publicProfile.description,
      category: synchronized.publicProfile.category,
      contactEmail: synchronized.publicProfile.contactEmail,
      contactPhone: synchronized.publicProfile.contactPhone,
      address: synchronized.publicProfile.address,
    },
    {
      businessName: "Latest business name",
      description: "Latest business description",
      category: "Latest category",
      contactEmail: "latest@example.com",
      contactPhone: "555-0199",
      address: "25 Market Street",
    },
  );
  assert.equal(synchronized.templateId, current.templateId);
  assert.deepEqual(synchronized.content, current.content);
  assert.deepEqual(
    synchronized.publicProfile.visibility,
    current.publicProfile.visibility,
  );
  assert.notEqual(synchronized, current);
});

test("published response parsing validates only the configuration plus metadata", () => {
  const parsed = parsePublishedWebsiteResponse({
    ...configuration(),
    schemaVersion: 1,
    version: 3,
    publishedAt: "2026-01-01T00:00:00.000Z",
  });

  assert.equal(parsed.version, 3);
  assert.equal(parsed.publishedAt, "2026-01-01T00:00:00.000Z");
  assert.equal(parsed.publicProfile.contactPhone, "555-0100");
  assert.throws(() =>
    parsePublishedWebsiteResponse({
      ...configuration(),
      schemaVersion: 1,
      version: 3,
      publishedAt: "2026-01-01T00:00:00.000Z",
      ownerUid: "untrusted",
    }),
  );
});

test("all registered templates render the shared headline and light theme", () => {
  const templateIds = [
    "local-service-v1",
    "modern-professional-v1",
    "classic-trade-v1",
  ] as const;

  for (const templateId of templateIds) {
    const markup = renderToStaticMarkup(
      createElement(WebsiteTemplate, {
        configuration: configuration({
          templateId,
          content: {
            ...configuration().content,
            themePresetId: "navy-gold-v1",
          },
        }),
      }),
    );
    assert.match(markup, new RegExp(`data-template="${templateId}"`));
    assert.match(markup, /data-theme="navy-gold-v1"/);
    assert.match(markup, /Repair with care/);
  }
});

test("contact section omits disabled values and requires enabled non-empty contact", () => {
  const noVisibleContact = renderToStaticMarkup(
    createElement(WebsiteTemplate, { configuration: configuration() }),
  );
  assert.doesNotMatch(noVisibleContact, />Contact</);
  assert.doesNotMatch(noVisibleContact, /contact@example\.com/);
  assert.doesNotMatch(noVisibleContact, /555-0100/);
  assert.doesNotMatch(noVisibleContact, /10 Main Street/);
  assert.doesNotMatch(noVisibleContact, /Private profile description/);

  const emailVisible = renderToStaticMarkup(
    createElement(WebsiteTemplate, {
      configuration: configuration({
        publicProfile: {
          ...configuration().publicProfile,
          visibility: {
            showEmail: true,
            showPhone: false,
            showAddress: false,
          },
        },
      }),
    }),
  );
  assert.match(emailVisible, />Contact</);
  assert.match(emailVisible, /contact@example\.com/);
  assert.doesNotMatch(emailVisible, /555-0100/);
  assert.doesNotMatch(emailVisible, /10 Main Street/);

  const emptyEnabledContact = renderToStaticMarkup(
    createElement(WebsiteTemplate, {
      configuration: configuration({
        publicProfile: {
          ...configuration().publicProfile,
          contactEmail: "  ",
          contactPhone: null,
          address: "",
          visibility: {
            showEmail: true,
            showPhone: true,
            showAddress: true,
          },
        },
      }),
    }),
  );
  assert.doesNotMatch(emptyEnabledContact, />Contact</);
});

test("contact section also respects the section toggle", () => {
  const markup = renderToStaticMarkup(
    createElement(WebsiteTemplate, {
      configuration: configuration({
        publicProfile: {
          ...configuration().publicProfile,
          visibility: {
            showEmail: true,
            showPhone: false,
            showAddress: false,
          },
        },
        content: {
          ...configuration().content,
          sections: { about: false, contact: false },
        },
      }),
    }),
  );

  assert.doesNotMatch(markup, />Contact</);
  assert.doesNotMatch(markup, /contact@example\.com/);
});

test("history navigation refreshes only when returning to the website editor", () => {
  let pathname = "/account/businesses/business-id/edit";
  let refreshCount = 0;
  const scheduled: Array<() => void> = [];
  const handlers = createWebsiteHistoryRefreshHandlers(
    () => pathname,
    () => {
      refreshCount += 1;
    },
    (callback) => scheduled.push(callback),
  );

  handlers.onPopState();
  assert.equal(scheduled.length, 0);

  pathname = "/account/businesses/business-id/website";
  handlers.onPopState();
  assert.equal(scheduled.length, 1);
  scheduled.shift()?.();
  assert.equal(refreshCount, 1);

  pathname = "/account/businesses";
  handlers.onPageShow({ persisted: true });
  assert.equal(scheduled.length, 0);

  pathname = "/account/businesses/business-id/website";
  handlers.onPageShow({ persisted: false });
  assert.equal(scheduled.length, 0);
  handlers.onPageShow({ persisted: true });
  scheduled.shift()?.();
  assert.equal(refreshCount, 2);
});

test("duplicate back-forward events schedule a single editor refresh", () => {
  const scheduled: Array<() => void> = [];
  let refreshCount = 0;
  const handlers = createWebsiteHistoryRefreshHandlers(
    () => "/account/businesses/business-id/website",
    () => {
      refreshCount += 1;
    },
    (callback) => scheduled.push(callback),
  );

  handlers.onPopState();
  handlers.onPageShow({ persisted: true });
  assert.equal(scheduled.length, 1);
  scheduled.shift()?.();
  assert.equal(refreshCount, 1);
});
