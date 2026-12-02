"use client";
import { useEffect, useRef, useState } from "react";
import { Settings2, X } from "lucide-react";
import { normalizeEndpoint, type Locale } from "@/lib/model";
import { Button } from "./ui/button";

type Props = {
  locale: Locale;
  baseURL: string;
  model: string;
  apiKey: string;
  onClose: () => void;
  onSave: (url: string, model: string, key: string) => void;
};
export function Settings(props: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [url, setUrl] = useState(props.baseURL),
    [model, setModel] = useState(props.model),
    [key, setKey] = useState(props.apiKey);
  const [error, setError] = useState(false);
  const zh = props.locale === "zh";
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      onCancel={props.onClose}
      aria-labelledby="settings-title"
      className="settings-dialog"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          try {
            const base = normalizeEndpoint(url);
            if (!model.trim()) throw new Error();
            props.onSave(base, model.trim(), key.trim());
          } catch {
            setError(true);
          }
        }}
      >
        <div className="dialog-heading">
          <Settings2 size={20} />
          <h2 id="settings-title">{zh ? "模型设置" : "Model settings"}</h2>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label={zh ? "关闭" : "Close"}
            onClick={props.onClose}
          >
            <X size={18} />
          </Button>
        </div>
        <p>
          {zh
            ? "生成时，浏览器会将原文直接发送到下方的 OpenAI 兼容服务。"
            : "Your browser sends the source directly to the OpenAI-compatible endpoint below when you generate."}
        </p>
        <label>
          Base URL
          <input
            type="url"
            required
            maxLength={2048}
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setKey("");
            }}
          />
        </label>
        <label>
          {zh ? "模型名称" : "Model name"}
          <input
            required
            maxLength={160}
            value={model}
            onChange={(e) => setModel(e.target.value)}
          />
        </label>
        <label>
          API Key
          <input
            type="password"
            value={key}
            autoComplete="off"
            placeholder={
              zh ? "本地免密服务可留空" : "Optional for local endpoints"
            }
            onChange={(e) => setKey(e.target.value)}
          />
        </label>
        <small>
          {zh
            ? "密钥仅保存在当前页面内存中。服务需允许浏览器跨域请求（CORS）。"
            : "The key is held in page memory. The provider must allow cross-origin browser requests (CORS)."}
        </small>
        {error && (
          <p role="alert">
            {zh
              ? "请填写模型名和有效的 HTTPS 地址。本机服务可使用 HTTP。"
              : "Enter a model and a valid HTTPS URL. HTTP is supported for localhost."}
          </p>
        )}
        <Button type="submit">{zh ? "保存设置" : "Save settings"}</Button>
      </form>
    </dialog>
  );
}
