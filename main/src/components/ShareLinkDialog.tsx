"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type ShareLinkDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  url: string;
  title: string;
  description: string;
  /** Web Share API title */
  shareTitle?: string;
  /** Web Share API text */
  shareText?: string;
  seed?: string;
};

export default function ShareLinkDialog({
  open,
  onOpenChange,
  url,
  title,
  description,
  shareTitle,
  shareText,
  seed = "share",
}: ShareLinkDialogProps) {
  const [shareHint, setShareHint] = useState("");
  const [canSystemShare, setCanSystemShare] = useState(false);

  useEffect(() => {
    if (!open) return;
    setShareHint("");
    setCanSystemShare(typeof navigator.share === "function");
  }, [open, url]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setShareHint("链接已复制");
      window.setTimeout(() => setShareHint(""), 2000);
    } catch {
      // Clipboard API needs https or localhost.
      window.prompt("复制链接分享：", url);
    }
  };

  const systemShare = async () => {
    try {
      await navigator.share({
        title: shareTitle ?? title,
        text: shareText ?? description,
        url,
      });
    } catch {
      // User closed the share sheet.
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm" tape="both" seed={seed}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {url && (
          <div className="flex flex-col items-center gap-3">
            <div className="rounded-md border border-pencil-mark bg-white p-3">
              <QRCodeSVG value={url} size={208} level="M" marginSize={1} />
            </div>
            <p className="max-w-full text-center text-sm break-all text-ink-soft">
              {url}
            </p>
          </div>
        )}
        <DialogFooter className="items-center">
          {shareHint && <span className="text-sm text-ink-soft">{shareHint}</span>}
          {canSystemShare && (
            <Button variant="outline" onClick={() => void systemShare()}>
              直接分享
            </Button>
          )}
          <Button onClick={() => void copyLink()}>复制链接</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
