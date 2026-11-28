"use client";

import { useActionState } from "react";
import { saveProfile, type FormState } from "@/app/actions";
import { AGE_RANGES, AREAS, COMM_STYLES } from "@/lib/constants";
import { ChoiceChip } from "./ui";

type Initial = { displayName: string; ageRange?: string; area?: string; commStyle?: string };

export function ProfileForm({ initial, submitLabel }: { initial: Initial; submitLabel: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProfile, undefined);

  return (
    <form action={action} className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="displayName" className="text-[13px] font-bold">
          What should we call you?
        </label>
        <input
          id="displayName"
          name="displayName"
          required
          maxLength={60}
          autoComplete="given-name"
          defaultValue={initial.displayName}
          className="field"
        />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[13px] font-bold">Your age range</legend>
        <div className="flex flex-wrap gap-2">
          {AGE_RANGES.map((a) => (
            <ChoiceChip key={a} name="ageRange" value={a} label={a} defaultChecked={initial.ageRange === a} required />
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="area" className="text-[13px] font-bold">
          Where in Accra are you?
        </label>
        <select id="area" name="area" required defaultValue={initial.area ?? ""} className="field">
          <option value="" disabled>
            Choose your area
          </option>
          {AREAS.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[13px] font-bold">How do you like to keep in touch?</legend>
        <div className="flex flex-wrap gap-2">
          {COMM_STYLES.map((c) => (
            <ChoiceChip key={c} name="commStyle" value={c} label={c} defaultChecked={initial.commStyle === c} required />
          ))}
        </div>
      </fieldset>

      {state?.error && (
        <p role="alert" className="rounded-xl bg-pink-soft px-3 py-2 text-sm text-pink-dark">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="h-[52px] rounded-[14px] bg-pink text-[15px] font-bold text-white disabled:opacity-60"
      >
        {pending ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}
