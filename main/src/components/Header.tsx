"use client";

import { useState } from "react";
import Link from "next/link";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";
import UserProfile from "@/components/UserProfile";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { Paper } from "@/components/ui/paper";

const NAV_LINKS = [
  { href: "/", label: "主页" },
  { href: "/leaderboard", label: "🏆 排行榜" },
  { href: "/whitepaper", label: "📖说明书📖" },
] as const;

const MORE_PLAYS = [
  { href: "/free_shadowing", label: "自由跟读" },
  { href: "/free_shadowing/free", label: "超自由跟读" },
  {
    href: "https://lang-bot.aidimsum.com/pet",
    label: "同包仔学粤语！",
    external: true,
  },
] as const;

export default function Header() {
  const [showMiniProgram, setShowMiniProgram] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-20 bg-background/90 backdrop-blur-md">
        <div className="mx-3 flex flex-col gap-2 py-3 sm:mx-5 sm:gap-3 md:flex-row md:items-center">
          <UserProfile className="py-0 mx-0 shrink-0" />
          <nav
            className="flex flex-wrap items-center gap-1.5 sm:gap-2"
            aria-label="主导航"
          >
            {/* Order: 主页 → 更多玩法 → 排行榜 → 说明书 → 小程序 */}
            <Button asChild variant="outline" size="sm">
              <Link href="/">{NAV_LINKS[0].label}</Link>
            </Button>
            <DropdownMenuPrimitive.Root open={moreOpen} onOpenChange={setMoreOpen}>
              <DropdownMenuPrimitive.Trigger asChild>
                <Button variant="outline" size="sm" aria-haspopup="menu">
                  更多玩法
                  <Icon
                    name="chevron-down"
                    size={14}
                    className={`transition-transform duration-200 ${moreOpen ? "rotate-180" : ""}`}
                  />
                </Button>
              </DropdownMenuPrimitive.Trigger>
              <DropdownMenuPrimitive.Portal>
                <DropdownMenuPrimitive.Content asChild sideOffset={6} align="start">
                  <Paper
                    stock="card"
                    tape="top"
                    seed="header-more-plays"
                    className="z-50 min-w-44 p-1.5 outline-hidden data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
                  >
                    {MORE_PLAYS.map((item) => (
                      <DropdownMenuPrimitive.Item key={item.href} asChild>
                        {"external" in item && item.external ? (
                          <a
                            href={item.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block cursor-pointer rounded-sm px-3 py-2 text-[15px] font-hand font-bold text-ink outline-hidden hover:bg-sticky-yellow/60 focus:bg-sticky-yellow/60"
                          >
                            {item.label}
                          </a>
                        ) : (
                          <Link
                            href={item.href}
                            className="block cursor-pointer rounded-sm px-3 py-2 text-[15px] font-hand font-bold text-ink outline-hidden hover:bg-sticky-yellow/60 focus:bg-sticky-yellow/60"
                          >
                            {item.label}
                          </Link>
                        )}
                      </DropdownMenuPrimitive.Item>
                    ))}
                  </Paper>
                </DropdownMenuPrimitive.Content>
              </DropdownMenuPrimitive.Portal>
            </DropdownMenuPrimitive.Root>
            {NAV_LINKS.slice(1).map((link) => (
              <Button key={link.href} asChild variant="outline" size="sm">
                <Link href={link.href}>{link.label}</Link>
              </Button>
            ))}
            <Button
              type="button"
              size="sm"
              onClick={() => setShowMiniProgram(true)}
            >
              体验小程序版本
            </Button>
          </nav>
        </div>
      </header>

      <Dialog open={showMiniProgram} onOpenChange={setShowMiniProgram}>
        <DialogContent className="max-w-sm" tape="top">
          <DialogHeader>
            <DialogTitle>体验小程序版本</DialogTitle>
            <DialogDescription>微信扫码体验小程序版本</DialogDescription>
          </DialogHeader>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logos/ywyx_0.8.jpg"
            alt="粤语小程序二维码"
            className="mx-auto w-full rounded-sm"
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
