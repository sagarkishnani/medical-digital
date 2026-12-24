import { useEffect, useRef, useState } from "react";
import { tinaField, useTina } from "tinacms/dist/react";
import { PiStarFill, PiXLight } from "react-icons/pi";
import type { PromoPopupQuery, PromoPopupQueryVariables } from "../../../tina/__generated__/types";
import { lockScroll, unlockScroll } from "../../utils/scrollLock";
import { mediaUrl } from "../../utils/mediaUrl";

interface Props {
  query: string;
  variables: PromoPopupQueryVariables;
  data: PromoPopupQuery;
}

type Promo = PromoPopupQuery["promoPopup"];

interface ContentProps {
  promo: Promo;
  titleId: string;
  onClose: () => void;
}

const DISMISSED_KEY = "medical-digital-promo-dismissed";
const DEFAULT_DELAY_SECONDS = 5;
const TITLE_ID = "promo-popup-title";

const SPARKLES = [
  { left: "6%", size: 4, delay: "0s", duration: "7s" },
  { left: "14%", size: 6, delay: "2.5s", duration: "6s" },
  { left: "22%", size: 3, delay: "4.2s", duration: "8s" },
  { left: "31%", size: 5, delay: "1.1s", duration: "6.5s" },
  { left: "40%", size: 3, delay: "3.6s", duration: "7.5s" },
  { left: "49%", size: 4, delay: "0.6s", duration: "6s" },
  { left: "58%", size: 6, delay: "5s", duration: "7s" },
  { left: "66%", size: 3, delay: "1.8s", duration: "8s" },
  { left: "74%", size: 5, delay: "3s", duration: "6.5s" },
  { left: "82%", size: 4, delay: "0.3s", duration: "7.5s" },
  { left: "89%", size: 3, delay: "4.6s", duration: "6s" },
  { left: "95%", size: 5, delay: "2.1s", duration: "7s" },
];

function readDismissed(): string | null {
  try {
    return localStorage.getItem(DISMISSED_KEY);
  } catch {
    return null;
  }
}

function writeDismissed(campaign: string) {
  try {
    localStorage.setItem(DISMISSED_KEY, campaign);
  } catch {}
}

function StandardContent({ promo, titleId, onClose }: ContentProps) {
  const image = mediaUrl(promo.image);

  return (
    <>
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar"
        className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-pill bg-surface/90 text-brand-secondary-dark shadow transition-colors hover:bg-greyscale-lightest"
      >
        <PiXLight aria-hidden="true" className="h-5 w-5" />
      </button>

      {image && (
        <img
          src={image}
          alt={promo.imageAlt || ""}
          className="max-h-[50vh] w-full object-cover"
          data-tina-field={tinaField(promo, "image")}
        />
      )}

      <div className="flex flex-col gap-3 p-6 md:p-8">
        {promo.title && (
          <h2 id={titleId} className="pr-10 text-heading-h3 text-brand-secondary-dark" data-tina-field={tinaField(promo, "title")}>
            {promo.title}
          </h2>
        )}
        {promo.text && (
          <p className="whitespace-pre-line text-body-md text-content-muted" data-tina-field={tinaField(promo, "text")}>
            {promo.text}
          </p>
        )}
        {promo.buttonLabel && promo.buttonUrl && (
          <a
            href={promo.buttonUrl}
            onClick={onClose}
            className="btn-primary mt-2 self-start px-8"
            data-tina-field={tinaField(promo, "buttonLabel")}
          >
            {promo.buttonLabel}
          </a>
        )}
      </div>
    </>
  );
}

function FallingSparkles() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden">
      {SPARKLES.map((sparkle) => (
        <span
          key={sparkle.left}
          className="absolute inset-y-0 animate-festive-fall"
          style={{ left: sparkle.left, animationDelay: sparkle.delay, animationDuration: sparkle.duration }}
        >
          <span
            className="block rounded-pill bg-festive-gold-light shadow-[0_0_6px_rgb(248_220_148/0.8)]"
            style={{ width: sparkle.size, height: sparkle.size }}
          />
        </span>
      ))}
    </div>
  );
}

function FestiveContent({ promo, titleId, onClose }: ContentProps) {
  const logo = mediaUrl(promo.logo);
  const animated = promo.animations === true;

  return (
    <div className="relative bg-gradient-to-b from-brand-secondary to-brand-secondary-darkest">
      {animated && <FallingSparkles />}

      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar"
        className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-pill bg-white/10 text-white transition-colors hover:bg-white/20"
      >
        <PiXLight aria-hidden="true" className="h-5 w-5" />
      </button>

      <div className="relative flex flex-col items-center gap-3 px-6 pb-8 pt-10 text-center text-white md:px-10">
        <span aria-hidden="true" className="relative mb-1 flex h-14 w-14 items-center justify-center">
          {animated && <span className="absolute inset-0 animate-festive-glow rounded-pill bg-festive-gold/40 blur-md" />}
          <PiStarFill className="relative h-12 w-12 text-festive-gold" />
        </span>

        {promo.title && (
          <h2 id={titleId} className="text-heading-h2 text-white" data-tina-field={tinaField(promo, "title")}>
            {promo.title}
          </h2>
        )}
        {promo.subtitle && (
          <p className="-mt-1 text-body-lg text-white/85" data-tina-field={tinaField(promo, "subtitle")}>
            {promo.subtitle}
          </p>
        )}
        {promo.signature && (
          <p className="text-heading-h4 font-semibold text-white" data-tina-field={tinaField(promo, "signature")}>
            {promo.signature}
          </p>
        )}
        {promo.text && (
          <p className="mt-2 whitespace-pre-line text-body-md text-white/85" data-tina-field={tinaField(promo, "text")}>
            {promo.text}
          </p>
        )}
        {logo && (
          <img
            src={logo}
            alt={promo.logoAlt || ""}
            className="mt-4 max-h-14 w-auto max-w-full"
            data-tina-field={tinaField(promo, "logo")}
          />
        )}
        {promo.buttonLabel && promo.buttonUrl && (
          <a
            href={promo.buttonUrl}
            onClick={onClose}
            className="btn-primary mt-4 px-8"
            data-tina-field={tinaField(promo, "buttonLabel")}
          >
            {promo.buttonLabel}
          </a>
        )}
      </div>
    </div>
  );
}

export default function PromoPopupReact({ query, variables, data: initialData }: Props) {
  const { data } = useTina<PromoPopupQuery>({ query, variables, data: initialData });
  const promo = data.promoPopup;
  const campaign = promo.campaign || promo.title || "promo";
  const festive = promo.variant === "festivo";
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Dentro del editor de Tina el popup se muestra siempre, para poder editarlo.
    const inEditor = window.self !== window.top;
    if (!inEditor && readDismissed() === campaign) return;
    const delay = inEditor ? 0 : (promo.delaySeconds ?? DEFAULT_DELAY_SECONDS) * 1000;
    const timer = window.setTimeout(() => setOpen(true), delay);
    return () => window.clearTimeout(timer);
  }, [campaign, promo.delaySeconds]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;
    if (!dialog.open) dialog.showModal();
    lockScroll();
    return unlockScroll;
  }, [open]);

  const close = () => {
    writeDismissed(campaign);
    dialogRef.current?.close();
    setOpen(false);
  };

  if (!promo.enabled || !open) return null;

  const Content = festive ? FestiveContent : StandardContent;
  const variantClass = festive ? "border-[3px] border-festive-gold bg-brand-secondary-darkest text-white" : "bg-surface text-content";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={promo.title ? TITLE_ID : undefined}
      aria-label={promo.title ? undefined : "Promoción"}
      onClose={close}
      onClick={(event) => event.target === dialogRef.current && close()}
      className={`max-h-[90vh] w-[calc(100%-2rem)] max-w-[520px] overflow-y-auto rounded-2xl p-0 shadow-2xl backdrop:bg-brand-secondary-darkest/55 backdrop:backdrop-blur-sm open:animate-modal-in backdrop:animate-fade-in ${variantClass}`}
    >
      <Content promo={promo} titleId={TITLE_ID} onClose={close} />
    </dialog>
  );
}
