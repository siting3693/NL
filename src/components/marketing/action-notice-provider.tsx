"use client";

import {
  createContext,
  useContext,
  useState,
  type MouseEventHandler,
  type ReactNode,
} from "react";
import { Button, Dialog, type ButtonProps } from "@/components/ui";

type NoticeKind = "get-started" | "sign-in";

const noticeContent: Record<
  NoticeKind,
  { title: string; description: string; detail: string }
> = {
  "get-started": {
    title: "Registration is coming soon",
    description:
      "NL BizFlow account creation is planned for a later phase and is not available yet.",
    detail:
      "This notice is informational only. It will not create an account or collect your contact details.",
  },
  "sign-in": {
    title: "Account access will be available later",
    description:
      "Sign-in is not available yet because account access has not been implemented.",
    detail:
      "Please check back in a later phase. No sign-in page or authentication flow is active.",
  },
};

interface ActionNoticeContextValue {
  showNotice: (kind: NoticeKind) => void;
}

const ActionNoticeContext = createContext<ActionNoticeContextValue | null>(null);

export function ActionNoticeProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<NoticeKind | null>(null);
  const content = notice ? noticeContent[notice] : null;

  return (
    <ActionNoticeContext.Provider value={{ showNotice: setNotice }}>
      {children}
      <Dialog
        open={notice !== null}
        onOpenChange={(open) => {
          if (!open) setNotice(null);
        }}
        title={content?.title ?? ""}
        description={content?.description}
        footer={
          <Button type="button" variant="secondary" onClick={() => setNotice(null)}>
            Close
          </Button>
        }
      >
        {content ? (
          <p className="text-sm leading-6 text-muted-foreground">{content.detail}</p>
        ) : null}
      </Dialog>
    </ActionNoticeContext.Provider>
  );
}

export function ActionNoticeButton({
  notice,
  onClick,
  ...buttonProps
}: {
  notice: NoticeKind;
  onClick?: MouseEventHandler<HTMLButtonElement>;
} & Omit<ButtonProps, "onClick">) {
  const context = useContext(ActionNoticeContext);

  if (!context) {
    throw new Error("ActionNoticeButton must be rendered inside ActionNoticeProvider.");
  }

  return (
    <Button
      {...buttonProps}
      type="button"
      aria-haspopup="dialog"
      onClick={(event) => {
        context.showNotice(notice);
        onClick?.(event);
      }}
    />
  );
}
