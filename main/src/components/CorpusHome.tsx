"use client";
import React, { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import Category from "@/components/Category";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { CORPUS_OPTIONS, type CorpusId } from "@/data/corpusOptions";

export default function CorpusHome({
  initialCorpusId = CORPUS_OPTIONS[0].value,
}: {
  initialCorpusId?: CorpusId;
}) {
  const [corpusId, setCorpusId] = useState<CorpusId>(initialCorpusId);
  const [shareHint, setShareHint] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [canSystemShare, setCanSystemShare] = useState(false);

  const corpus = CORPUS_OPTIONS.find((opt) => opt.value === corpusId);
  const corpusLabel = corpus?.label;

  const corpusDescription = corpus?.description;

  const changeCorpus = (id: CorpusId) => {
    setCorpusId(id);
    const slug = CORPUS_OPTIONS.find((opt) => opt.value === id)?.slug;
    // Keep the address bar on the collection's share URL without a navigation.
    if (slug) window.history.replaceState(null, "", `/${slug}`);
  };

  const openShare = () => {
    if (!corpus) return;
    setShareUrl(`${window.location.origin}/${corpus.slug}`);
    setShareHint("");
    // Read on click, not during render, so server and client markup match.
    setCanSystemShare(typeof navigator.share === "function");
    setShareOpen(true);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareHint("链接已复制");
      window.setTimeout(() => setShareHint(""), 2000);
    } catch {
      // Clipboard API needs https or localhost.
      window.prompt("复制链接分享：", shareUrl);
    }
  };

  const systemShare = async () => {
    if (!corpus) return;
    try {
      await navigator.share({
        title: `${corpus.label} | 跟住读`,
        text: corpus.description,
        url: shareUrl,
      });
    } catch {
      // User closed the share sheet.
    }
  };


  return (
    <div className="">
      <Header />
      {/* A selector here: 切换语料集：粤语万句多用途生活场景有声语料集、广府童谣、 小猪佩奇粤语音频语料集*/}
      <div className="mx-4 mt-5 flex items-center justify-end sm:mx-8">
        <div className="flex min-w-0 items-center gap-2">
          <Label htmlFor="corpus-select" className="shrink-0">
            切换合集：
          </Label>
          <NativeSelect
            id="corpus-select"
            className="max-w-full"
            value={corpusId}
            onChange={(e) => changeCorpus(e.target.value as CorpusId)}
          >
            {CORPUS_OPTIONS.map((opt) => (
              <NativeSelectOption key={opt.value} value={opt.value}>
                {opt.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      </div>
      {/* TODO: Here is the title and description of the selected corpus */}
      <Card className="mx-4 mt-4 gap-2 sm:mx-8" tape="corner" seed={corpusId}>
        <CardHeader>
          <div className="flex items-start justify-between gap-2">
            <CardTitle>{corpusLabel}</CardTitle>
            <Button variant="ghost" size="sm" className="shrink-0" onClick={openShare}>
              分享 🔗
            </Button>
          </div>
          <CardDescription className="text-base">{corpusDescription}</CardDescription>
        </CardHeader>
      </Card>
      {/* A link here with emoji index finger right to [AI DimSum 粤语语料库](https://search.aidimsum.com */}
      {/* <p className="mt-3 ml-8 text-sm">
        了解更多？👉&nbsp;&nbsp;
        <a
          href="https://search.aidimsum.com"
          target="_blank"
          rel="noopener noreferrer"
          className="text-green-600 underline decoration-green-300 underline-offset-2 hover:text-green-700"
        >
          AI DimSum 粤语语料库
        </a>
      </p> */}
      <Category key={corpusId} corpusId={corpusId} />
      <Footer />
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="max-w-sm" tape="both" seed={`share-${corpusId}`}>
          <DialogHeader>
            <DialogTitle>分享合集</DialogTitle>
            <DialogDescription>扫码打开「{corpusLabel}」，一齐跟住读～</DialogDescription>
          </DialogHeader>
          {shareUrl && (
            <div className="flex flex-col items-center gap-3">
              <div className="rounded-md border border-pencil-mark bg-white p-3">
                <QRCodeSVG value={shareUrl} size={208} level="M" marginSize={1} />
              </div>
              <p className="max-w-full text-center text-sm break-all text-ink-soft">{shareUrl}</p>
            </div>
          )}
          <DialogFooter className="items-center">
            {shareHint && <span className="text-sm text-ink-soft">{shareHint}</span>}
            {canSystemShare && (
              <Button variant="outline" onClick={() => void systemShare()}>
                系统分享
              </Button>
            )}
            <Button onClick={() => void copyLink()}>复制链接</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
