"use client";

import {
  useEffect,
  useState,
} from "react";

import { usePathname } from "next/navigation";

import { api, SignInRequired } from "./auth-api";

import {
  getDashboardRedirect,
  type DashboardMember,
} from "./dashboard-access";

type Member = DashboardMember & {
  name: string;
  email: string;
  studentId?: string;
  reason?: string;
};

export function useDashboardAccess() {
  const path = usePathname();

  const [result, setResult] = useState<{
    path: string;
    user?: Member;
    error?: string;
  }>();

  useEffect(() => {
    let active = true;

    setResult(undefined);

    async function check() {
      const user = await api<Member>(
        "/account/status",
        undefined,
        true
      ).catch((error) => {
        if (error instanceof SignInRequired) {
          return null;
        }

        throw error;
      });

      if (!active) {
        return;
      }

      const target = getDashboardRedirect(
        user,
        path
      );

      if (target) {
        location.replace(target);
      } else if (user) {
        setResult({
          path,
          user,
        });
      }
    }

    check().catch(() => {
      if (active) {
        setResult({
          path,
          error:
            "Could not verify your account. Please retry.",
        });
      }
    });

    function restore(
      e: PageTransitionEvent
    ) {
      if (e.persisted) {
        location.reload();
      }
    }

    window.addEventListener(
      "pageshow",
      restore
    );

    return () => {
      active = false;

      window.removeEventListener(
        "pageshow",
        restore
      );
    };
  }, [path]);

  return {
    user:
      result?.path === path
        ? result.user
        : undefined,

    error:
      result?.path === path
        ? result.error
        : undefined,
  };
}