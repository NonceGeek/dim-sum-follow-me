"use client";
import React, { useState } from "react";
import Category from "@/components/Category";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import ShareLinkDialog from "@/components/ShareLinkDialog";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { CORPUS_OPTIONS, type CorpusId } from "@/data/corpusOptions";

export default function CorpusHome({
  initialCorpusId = CORPUS_OPTIONS[0].value,
}: {
  initialCorpusId?: CorpusId;
}) {
  const [corpusId, setCorpusId] = useState<CorpusId>(initialCorpusId);
  const [shareUrl, setShareUrl] = useState("");
  const [shareOpen, setShareOpen] = useState(false);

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
    setShareOpen(true);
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
      <ShareLinkDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        url={shareUrl}
        title="分享合集"
        description={`扫码打开「${corpusLabel}」，一齐跟住读～`}
        shareTitle={corpus ? `${corpus.label} | 跟住读` : "跟住读"}
        shareText={corpus?.description}
        seed={`share-${corpusId}`}
      />
    </div>
  );
}
