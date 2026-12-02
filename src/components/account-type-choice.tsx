import { BriefcaseBusiness, UserRound } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

import type { AccountType } from "@/lib/account-experience";
export type { AccountType } from "@/lib/account-experience";

export function AccountTypeChoice({ value, onChange, disabled }: {
  value: AccountType;
  onChange: (value: AccountType) => void;
  disabled: boolean;
}) {
  return (
    <fieldset disabled={disabled}>
      <legend className="mb-2 text-sm font-medium">Account type</legend>
      <RadioGroup
        aria-label="Account type"
        value={value}
        disabled={disabled}
        onValueChange={(next) => {
          if (next === "freelancer" || next === "employee") onChange(next);
        }}
        className="grid grid-cols-2 gap-3"
      >
        {([
          { value: "freelancer", label: "Freelancer", icon: UserRound },
          { value: "employee", label: "Employee", icon: BriefcaseBusiness },
        ] as const).map((option) => (
          <label key={option.value} className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border px-2 text-sm font-semibold transition-colors ${value === option.value ? "border-foreground bg-background/80" : "border-foreground/30 bg-background/20"} ${disabled ? "cursor-not-allowed opacity-60" : "hover:bg-background/60"}`}>
            <RadioGroupItem value={option.value} aria-label={option.label} />
            <option.icon aria-hidden="true" className="size-4 shrink-0" />
            {option.label}
          </label>
        ))}
      </RadioGroup>
    </fieldset>
  );
}