import { useState } from "react";
import { errorMessage, fieldErrors } from "@/api/errors";
import { useSaveSettings } from "@/api/hooks/settings";
import type { ShopSettings } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { centsToEtbInput, tryParseEtbToCents } from "@/lib/money";
import { useUnsavedChangesPrompt } from "@/lib/use-unsaved-changes";
import { Switch } from "./switch";
import { SaveBar } from "./ui";

interface FormValue {
  settings: ShopSettings;
  fee: string;
  threshold: string;
}

const toForm = (s: ShopSettings): FormValue => ({
  settings: s,
  fee: centsToEtbInput(s.deliveryFeeCents),
  threshold: centsToEtbInput(s.freeDeliveryThresholdCents),
});

export function SettingsForm({ initial }: { initial: ShopSettings }) {
  const save = useSaveSettings();
  const [baseline, setBaseline] = useState(() => toForm(initial));
  const [form, setForm] = useState(baseline);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const s = form.settings;

  const dirty = JSON.stringify(form) !== JSON.stringify(baseline);
  useUnsavedChangesPrompt(dirty);

  const set = <K extends keyof ShopSettings>(k: K, v: ShopSettings[K]) => {
    setForm((f) => ({ ...f, settings: { ...f.settings, [k]: v } }));
    setStatus(null);
  };
  const setMoney = (k: "fee" | "threshold", v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setStatus(null);
  };

  function submit() {
    if (save.isPending) return;
    const deliveryFeeCents = tryParseEtbToCents(form.fee.trim() || "0");
    const freeDeliveryThresholdCents = tryParseEtbToCents(form.threshold.trim() || "0");
    const local: Record<string, string> = {};
    if (deliveryFeeCents === null) local.deliveryFeeCents = "Enter an amount like 150 or 150.50";
    if (freeDeliveryThresholdCents === null) local.freeDeliveryThresholdCents = "Enter an amount like 3000";
    if (deliveryFeeCents === null || freeDeliveryThresholdCents === null) {
      setErrors(local);
      setStatus({ ok: false, text: "Please check the highlighted fields." });
      return;
    }
    setErrors({});
    // The footer has its own screen and save (Website → Footer); leaving it out keeps it as saved.
    const { footer: _footer, ...shopInfo } = s;
    save.mutate(
      { ...shopInfo, deliveryFeeCents, freeDeliveryThresholdCents },
      {
        onSuccess: (saved) => {
          const next = toForm(saved);
          setBaseline(next);
          setForm(next);
          setStatus({ ok: true, text: "Saved. The website is updated." });
        },
        onError: (err) => {
          setErrors(fieldErrors(err));
          setStatus({ ok: false, text: errorMessage(err) });
        },
      },
    );
  }

  const group = "flex flex-col gap-4 rounded-[18px] bg-white p-5";
  const heading = "text-xs font-semibold tracking-wide text-fog";

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex flex-col gap-5"
    >
      <section className={group}>
        <h2 className={heading}>ORDERS</h2>
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[16px] font-medium">Accepting online orders</p>
            <p className="text-[13px] text-fog">Turn off on holidays or when you&apos;re out of stock.</p>
          </div>
          <Switch
            checked={s.acceptingOrders}
            onChange={(v) => set("acceptingOrders", v)}
            label="Accepting online orders"
          />
        </div>
      </section>

      <section className={group}>
        <h2 className={heading}>ANNOUNCEMENT BAR</h2>
        <div className="flex items-center justify-between gap-4">
          <p className="text-[16px] font-medium">Show at the top of the website</p>
          <Switch
            checked={s.announcement.enabled}
            onChange={(v) => set("announcement", { ...s.announcement, enabled: v })}
            label="Show announcement"
          />
        </div>
        <Field label="Text" error={errors["announcement.text"]}>
          <Input
            value={s.announcement.text}
            maxLength={140}
            onChange={(e) => set("announcement", { ...s.announcement, text: e.target.value })}
            placeholder="Free delivery on orders over 3,000 ETB this week"
          />
        </Field>
      </section>

      <section className={`${group} md:grid md:grid-cols-2`}>
        <h2 className={`${heading} md:col-span-2`}>CONTACT & HOURS</h2>
        <Field label="Shop name" error={errors.shopName}>
          <Input value={s.shopName} maxLength={60} onChange={(e) => set("shopName", e.target.value)} />
        </Field>
        <Field label="Opening hours" error={errors.openingHours}>
          <Input value={s.openingHours} maxLength={120} onChange={(e) => set("openingHours", e.target.value)} />
        </Field>
        <Field label="Address" error={errors.address}>
          <Input value={s.address} maxLength={200} onChange={(e) => set("address", e.target.value)} />
        </Field>
        <Field label="City" error={errors.city}>
          <Input value={s.city} maxLength={60} onChange={(e) => set("city", e.target.value)} />
        </Field>
        <Field label="Phone" error={errors.phone}>
          <Input value={s.phone} maxLength={30} onChange={(e) => set("phone", e.target.value)} type="tel" />
        </Field>
        <Field label="Google Maps link" error={errors.mapUrl}>
          <Input
            value={s.mapUrl}
            type="url"
            onChange={(e) => set("mapUrl", e.target.value)}
            placeholder="https://maps.app.goo.gl/…"
          />
        </Field>
        <Field label="Telegram username" error={errors.telegramUsername}>
          <Input
            value={s.telegramUsername}
            maxLength={40}
            autoCapitalize="none"
            onChange={(e) => set("telegramUsername", e.target.value)}
            placeholder="@lenscofe_bot"
          />
        </Field>
        <Field label="Instagram username" error={errors.instagramUsername}>
          <Input
            value={s.instagramUsername}
            maxLength={40}
            autoCapitalize="none"
            onChange={(e) => set("instagramUsername", e.target.value)}
            placeholder="@lenscofe"
          />
        </Field>
        <Field label="TikTok username" error={errors.tiktokUsername}>
          <Input
            value={s.tiktokUsername ?? ""}
            maxLength={40}
            autoCapitalize="none"
            onChange={(e) => set("tiktokUsername", e.target.value)}
            placeholder="@lenscofe"
          />
        </Field>
      </section>

      <section className={`${group} md:grid md:grid-cols-2`}>
        <h2 className={`${heading} md:col-span-2`}>DELIVERY & PICKUP</h2>
        <Field label="Delivery fee (ETB)" error={errors.deliveryFeeCents}>
          <Input value={form.fee} onChange={(e) => setMoney("fee", e.target.value)} inputMode="decimal" />
        </Field>
        <Field label="Free delivery from (ETB)" hint="0 = never free" error={errors.freeDeliveryThresholdCents}>
          <Input value={form.threshold} onChange={(e) => setMoney("threshold", e.target.value)} inputMode="decimal" />
        </Field>
        <Field label="Areas we deliver to" className="md:col-span-2" error={errors.deliveryAreas}>
          <Textarea
            rows={2}
            maxLength={400}
            value={s.deliveryAreas}
            onChange={(e) => set("deliveryAreas", e.target.value)}
          />
        </Field>
        <Field label="Pickup message" error={errors.pickupReadyText}>
          <Input value={s.pickupReadyText} maxLength={80} onChange={(e) => set("pickupReadyText", e.target.value)} />
        </Field>
      </section>

      <SaveBar
        error={status ? !status.ok : false}
        status={status?.text ?? (dirty ? "Unsaved changes" : "Changes go live as soon as you save.")}
      >
        <Button type="submit" disabled={save.isPending || !dirty} size="sm" className="min-h-10 px-5">
          {save.isPending ? "Saving…" : "Save"}
        </Button>
      </SaveBar>
    </form>
  );
}
