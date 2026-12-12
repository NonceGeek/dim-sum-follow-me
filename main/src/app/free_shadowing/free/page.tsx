"use client";
import { FormEvent, Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import FollowItemView from "@/components/FollowItemView";
import { buildCustomShadowingQuestion, type CustomShadowingMediaType } from "@/utils/customShadowing";
import { transcribeAudioBlob, transcribeAudioUrl, transcribeVideoBlob, transcribeVideoUrl } from "@/utils/transcribeApi";
import { synthesizeCantoneseAudio, type TtsVoice } from "@/utils/ttsApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Paper } from "@/components/ui/paper";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";

const fieldTitleClass = "text-[15px] font-bold text-ink";
const fieldLabelClass = `flex flex-col gap-1.5 ${fieldTitleClass}`;
const linkClass =
  "text-link underline decoration-marker/60 underline-offset-2 hover:text-link-hover";

type MediaSource = "upload" | "link" | "tts";
type ShadowingMode = CustomShadowingMediaType;

const VIDEO_EXT = /\.(mp4|webm|mov|m4v)(\?|#|$)/i;
const AUDIO_EXT = /\.(mp3|wav|m4a|ogg|aac|flac)(\?|#|$)/i;

function isVideoFile(file: File): boolean {
  if (file.type.startsWith("video/")) return true;
  if (file.type.startsWith("audio/")) return false;
  return VIDEO_EXT.test(file.name);
}

function isVideoUrl(url: string): boolean {
  if (VIDEO_EXT.test(url)) return true;
  if (AUDIO_EXT.test(url)) return false;
  // Ambiguous URLs (e.g. signed OSS links) default to audio.
  return false;
}

function readTextParam(searchParams: URLSearchParams): string {
  return (searchParams.get("st") ?? searchParams.get("text"))?.trim() ?? "";
}

function readShadowingMode(searchParams: URLSearchParams): ShadowingMode {
  if (searchParams.get("mode") === "video" || searchParams.get("video")) {
    return "video";
  }
  return "audio";
}

function buildFreeShadowingUrl(
  st: string,
  media?: string,
  shadowingMode: ShadowingMode = "audio",
): string {
  const params = new URLSearchParams({ st });
  // Keep mode=video even for local uploads (blob URLs are not put in the query).
  if (shadowingMode === "video") params.set("mode", "video");
  if (media) {
    if (shadowingMode === "video") {
      params.set("video", media);
    } else {
      params.set("audio", media);
    }
  }
  return `/free_shadowing/free?${params.toString()}`;
}

function FreeShadowingFreeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const textParam = readTextParam(searchParams);
  const audioParam = searchParams.get("audio")?.trim() ?? "";
  const videoParam = searchParams.get("video")?.trim() ?? "";
  const urlShadowingMode = readShadowingMode(searchParams);

  const [textInput, setTextInput] = useState(textParam);
  const [mediaSource, setMediaSource] = useState<MediaSource>("upload");
  // Form fields start empty; URL audio/video only drives the follow session above.
  const [mediaLinkInput, setMediaLinkInput] = useState("");
  const [ttsVoice, setTtsVoice] = useState<TtsVoice>("Kiki");
  const [sessionQuestion, setSessionQuestion] = useState<ReturnType<
    typeof buildCustomShadowingQuestion
  > | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recognizing, setRecognizing] = useState(false);
  const [recognizeProgress, setRecognizeProgress] = useState("");
  const [generatingTts, setGeneratingTts] = useState(false);
  const [uploadPreview, setUploadPreview] = useState<{
    url: string;
    kind: ShadowingMode;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);
  // Keep the File so we can recreate a blob URL after Strict Mode remounts.
  const localFileRef = useRef<File | null>(null);

  const questionFromUrl =
    textParam && (audioParam || videoParam)
      ? buildCustomShadowingQuestion(
          textParam,
          videoParam || audioParam,
          urlShadowingMode,
        )
      : null;
  const question = sessionQuestion ?? questionFromUrl;
  const hasUrlParams = [...searchParams.keys()].length > 0;

  const replaceObjectUrl = (file: File) => {
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    localFileRef.current = file;
    return url;
  };

  const clearUploadPreview = () => {
    setUploadPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return null;
    });
  };

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
      if (uploadPreview) URL.revokeObjectURL(uploadPreview.url);
    };
    // Only on real page leave; uploadPreview is revoked when replaced below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recreate a revoked blob URL so the FollowItemView video still plays after remount.
  useEffect(() => {
    if (!sessionQuestion?.videoUrl?.startsWith("blob:") || !localFileRef.current) return;
    const probe = document.createElement("video");
    probe.preload = "metadata";
    probe.src = sessionQuestion.videoUrl;
    const onError = () => {
      const url = replaceObjectUrl(localFileRef.current!);
      setSessionQuestion((prev) =>
        prev ? { ...prev, videoUrl: url, audioUrl: undefined } : prev,
      );
    };
    probe.addEventListener("error", onError);
    return () => probe.removeEventListener("error", onError);
  }, [sessionQuestion?.videoUrl]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const text = textInput.trim();
    if (!text) {
      setError("请输入跟读文本");
      return;
    }

    if (mediaSource === "link" || mediaSource === "tts") {
      const mediaUrl = mediaLinkInput.trim();
      if (!mediaUrl) {
        setError(mediaSource === "tts" ? "请先生成 AI 声音文件" : "请输入音/视频链接");
        return;
      }
      const kind: ShadowingMode =
        mediaSource === "tts" ? "audio" : isVideoUrl(mediaUrl) ? "video" : "audio";
      router.push(buildFreeShadowingUrl(text, mediaUrl, kind));
      return;
    }

    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setError("请上传音/视频文件");
      return;
    }

    const kind: ShadowingMode = isVideoFile(file) ? "video" : "audio";
    const url = replaceObjectUrl(file);
    setSessionQuestion(buildCustomShadowingQuestion(text, url, kind));
    router.replace(buildFreeShadowingUrl(text, undefined, kind), { scroll: false });
  };

  const handleRecognize = async () => {
    setError(null);
    setRecognizing(true);
    setRecognizeProgress("正在准备…");
    const reportProgress = (message: string) => setRecognizeProgress(message);
    try {
      let text: string;
      if (mediaSource === "upload") {
        const file = fileInputRef.current?.files?.[0];
        if (!file) {
          setError("请先上传音/视频文件");
          return;
        }
        text = isVideoFile(file)
          ? await transcribeVideoBlob(file, { onProgress: reportProgress })
          : (await transcribeAudioBlob(file)).transcript;
      } else {
        const mediaUrl = mediaLinkInput.trim();
        if (!mediaUrl) {
          setError("请先输入音/视频链接");
          return;
        }
        text = isVideoUrl(mediaUrl)
          ? await transcribeVideoUrl(mediaUrl, { onProgress: reportProgress })
          : await transcribeAudioUrl(mediaUrl);
      }

      if (!text) {
        setError("未能识别出文本");
        return;
      }
      setTextInput(text);
    } catch (err) {
      console.error("识别音/视频文本失败:", err);
      const message = err instanceof Error ? err.message : "识别失败";
      // Raw fetch TypeError is opaque; point users at CORS / link issues.
      setError(
        /failed to fetch/i.test(message)
          ? "无法加载该音/视频链接（可能被跨域限制）。请换可公开访问的链接，或改用本地上传。"
          : message,
      );
    } finally {
      setRecognizing(false);
      setRecognizeProgress("");
    }
  };

  const handleGenerateTts = async () => {
    setError(null);
    setGeneratingTts(true);
    try {
      const audioUrl = await synthesizeCantoneseAudio(textInput, ttsVoice);
      setMediaLinkInput(audioUrl);
    } catch (err) {
      console.error("AI 生成音频失败:", err);
      setError(err instanceof Error ? err.message : "AI 生成音频失败");
    } finally {
      setGeneratingTts(false);
    }
  };

  if (hasUrlParams) {
    if (question) {
      return (
        <FollowItemView questions={[question]} backHref="/free_shadowing/free" />
      );
    }

    return (
      <div className="mx-8 mt-6 max-w-2xl p-8 text-center">
        <p className="text-red">
          链接参数不完整：需要跟读文本（st）和音频链接（audio）或视频链接（video）。
        </p>
        <a href="/free_shadowing/free" className={`mt-4 inline-block ${linkClass}`}>
          返回设置
        </a>
      </div>
    );
  }

  const linkLooksVideo = isVideoUrl(mediaLinkInput.trim());

  return (
    <Paper
      stock="paper"
      tape="top"
      tilt={false}
      className="mx-4 my-6 max-w-2xl px-5 py-6 sm:mx-8 sm:px-8"
    >
      <h1 className="font-script text-3xl font-bold text-ink">超自由跟读</h1>

      <p className="mt-4 leading-relaxed text-ink-soft">
        自行输入跟读文本，并上传音/视频、粘贴链接，或用 AI 生成粤语声音，即可开始跟读练习。
      </p>
      <p className="mt-2 text-sm leading-relaxed text-pencil-text">
        使用链接或 AI 生成音频提交后，可通过 URL 分享本页；上传本地文件仅在当前浏览器会话内有效。AI
        音频链接约 24 小时内有效。
      </p>

      <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-5">
        <label className={fieldLabelClass}>
          跟读文本
          <Textarea
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="输入要跟读的原文，例如：行路唔好睇手机吖"
            rows={3}
            ruled
            className="font-normal"
          />
        </label>

        <div className="flex flex-col gap-3">
          <span className={fieldTitleClass}>音/视频来源</span>
          <RadioGroup
            value={mediaSource}
            onValueChange={(value) => {
              setMediaSource(value as MediaSource);
              clearUploadPreview();
            }}
            aria-label="音/视频来源"
          >
            <div className="flex items-center gap-2">
              <RadioGroupItem value="upload" id="media-mode-upload" />
              <Label htmlFor="media-mode-upload">加载本地音/视频</Label>
            </div>
            <div className="flex items-center gap-2">
              <RadioGroupItem value="link" id="media-mode-link" />
              <Label htmlFor="media-mode-link">粘贴音/视频链接</Label>
            </div>
            <div className="flex items-center gap-2">
              <RadioGroupItem value="tts" id="media-mode-tts" />
              <Label htmlFor="media-mode-tts">AI 生成声音文件</Label>
            </div>
          </RadioGroup>
        </div>

        {mediaSource === "upload" ? (
          <label className={fieldLabelClass}>
            音/视频文件
            <Input
              ref={fileInputRef}
              type="file"
              accept="audio/*,video/*,.mp3,.wav,.m4a,.ogg,.webm,.mp4,.mov,.m4v"
              className="font-normal"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                clearUploadPreview();
                if (!file) return;
                setUploadPreview({
                  url: URL.createObjectURL(file),
                  kind: isVideoFile(file) ? "video" : "audio",
                });
              }}
            />
            {uploadPreview?.kind === "video" && (
              <video
                controls
                playsInline
                preload="metadata"
                src={uploadPreview.url}
                className="mt-2 w-full max-w-md rounded-sm border border-pencil-mark"
              />
            )}
            {uploadPreview?.kind === "audio" && (
              <audio
                controls
                preload="metadata"
                src={uploadPreview.url}
                className="mt-2 w-full max-w-md"
              />
            )}
          </label>
        ) : mediaSource === "link" ? (
          <label className={fieldLabelClass}>
            音/视频链接
            <Input
              type="url"
              value={mediaLinkInput}
              onChange={(e) => setMediaLinkInput(e.target.value)}
              placeholder="https://example.com/audio.mp3 或 video.mp4"
              className="font-normal"
            />
            {mediaLinkInput.trim() &&
              (linkLooksVideo ? (
                <video
                  controls
                  playsInline
                  preload="metadata"
                  src={mediaLinkInput.trim()}
                  className="mt-2 w-full max-w-md rounded-sm border border-pencil-mark"
                />
              ) : (
                <audio
                  controls
                  preload="none"
                  src={mediaLinkInput.trim()}
                  className="mt-2 w-full max-w-md"
                />
              ))}
          </label>
        ) : (
          <div className="flex flex-col gap-3">
            <label className={fieldLabelClass}>
              音色
              <NativeSelect
                value={ttsVoice}
                onChange={(e) => setTtsVoice(e.target.value as TtsVoice)}
                className="font-normal"
              >
                <NativeSelectOption value="Kiki">Kiki（粤语女声）</NativeSelectOption>
                <NativeSelectOption value="Rocky">Rocky（粤语男声）</NativeSelectOption>
              </NativeSelect>
            </label>
            <Button
              type="button"
              variant="secondary"
              onClick={handleGenerateTts}
              disabled={generatingTts || !textInput.trim()}
              className="self-start"
            >
              {generatingTts ? "生成中…" : "根据跟读文本生成声音"}
            </Button>
            <label className={fieldLabelClass}>
              生成的音频链接
              <Input
                type="url"
                value={mediaLinkInput}
                onChange={(e) => setMediaLinkInput(e.target.value)}
                placeholder="生成后会自动填入音频链接"
                className="font-normal"
              />
            </label>
            {mediaLinkInput.trim() && (
              <audio
                controls
                preload="none"
                src={mediaLinkInput.trim()}
                className="w-full max-w-md"
              />
            )}
          </div>
        )}

        {(mediaSource === "upload" || mediaSource === "link") && (
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={handleRecognize}
              disabled={recognizing}
            >
              {recognizing ? "识别中…" : "识别音/视频内容，自动填入跟读文本"}
            </Button>
            {recognizing && recognizeProgress && (
              <span className="text-sm text-ink-soft" aria-live="polite">
                {recognizeProgress}
              </span>
            )}
          </div>
        )}

        {error && <p className="text-sm text-red">{error}</p>}

        <Button type="submit" size="lg" className="self-start">
          我要跟读！
        </Button>
      </form>

      <p className="mt-6 text-sm">
        <a href="/free_shadowing" className={linkClass}>
          返回语料库自由跟读
        </a>
      </p>
    </Paper>
  );
}

export default function FreeShadowingFreePage() {
  return (
    <div>
      <Header />
      <Suspense fallback={<div className="p-8 text-center text-ink-soft">加载中…</div>}>
        <FreeShadowingFreeContent />
      </Suspense>
      <Footer />
    </div>
  );
}
