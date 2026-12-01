import React, { useEffect, useRef, useState } from "react";
import avatarIcon from "../assets/icons/avatar.svg";
import {
  AVATAR_KEY,
  isValidImageType,
  isValidImageSize,
  parseStoredAvatar,
  resizeAndCropToDataUrl,
} from "../utils/avatarUtils";

export default function Avatar() {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(() =>
    parseStoredAvatar(localStorage.getItem(AVATAR_KEY))
  );
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      if (avatarUrl) localStorage.setItem(AVATAR_KEY, avatarUrl);
      else localStorage.removeItem(AVATAR_KEY);
    } catch {
      // Storage full or unavailable: keep the avatar in memory only.
    }
  }, [avatarUrl]);

  const openPicker = () => inputRef.current?.click();

  const handleFile = async (file: File) => {
    setError(null);
    if (!isValidImageType(file.type)) {
      setError("Please choose an image (PNG, JPG, WebP, or GIF).");
      return;
    }
    if (!isValidImageSize(file.size)) {
      setError("That image is too large (max 2 MB).");
      return;
    }
    try {
      setAvatarUrl(await resizeAndCropToDataUrl(file));
    } catch {
      setError("Could not read that image.");
    }
  };

  return (
    <span
      className="avatar"
      role="button"
      tabIndex={0}
      aria-label={avatarUrl ? "Change avatar image" : "Choose avatar image"}
      title="Change avatar"
      onClick={openPicker}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openPicker();
        }
      }}
    >
      <img src={avatarUrl || avatarIcon} alt="Your avatar" className="avatar-img" />
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="avatar-input"
        onChange={(e) => {
          const file = e.target.files && e.target.files[0];
          if (file) handleFile(file);
          e.target.value = "";
        }}
      />
      {avatarUrl && (
        <button
          type="button"
          className="avatar-remove"
          aria-label="Remove avatar"
          onClick={(e) => {
            e.stopPropagation();
            setAvatarUrl(null);
          }}
        >
          &times;
        </button>
      )}
      {error && (
        <span className="avatar-error" role="alert">
          {error}
        </span>
      )}
    </span>
  );
}
