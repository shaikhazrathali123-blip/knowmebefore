"use client";
import { IconPlayerPlayFilled } from "@tabler/icons-react";
import { useState } from "react";

/** The launch film: a picture until someone plays it, so nobody downloads a video they did not ask for. Phones get the tall one. */
export function Film() {
  const [src, setSrc] = useState("");
  if (src) return <div className="film"><video src={src} controls autoPlay playsInline aria-label="The Know Me First film. A voice says what the words on the screen say, over soft music." /></div>;
  return (
    <button type="button" className="film" onClick={() => setSrc(matchMedia("(max-width: 700px)").matches ? "/film-tall.mp4" : "/film.mp4")}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <picture><source media="(max-width: 700px)" srcSet="/film-tall.jpg" /><img src="/film.jpg" alt="" loading="lazy" /></picture>
      <span><IconPlayerPlayFilled size={24} aria-hidden="true" />Watch the film <small>36 seconds</small></span>
    </button>
  );
}
