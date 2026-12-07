"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ShieldCheckIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { BrandMark } from "@/components/brand/brand-mark";
import { SITE_CONFIG } from "@/config/site";
import { fadeIn, staggerContainer, staggerItem } from "@/lib/motion/presets";

function FloatingShape({
  className,
  delay = 0,
}: {
  className: string;
  delay?: number;
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      aria-hidden
      className={className}
      animate={
        prefersReducedMotion
          ? undefined
          : {
              y: [0, -10, 0],
              opacity: [0.35, 0.55, 0.35],
            }
      }
      transition={
        prefersReducedMotion
          ? undefined
          : {
              duration: 8,
              repeat: Infinity,
              ease: "easeInOut",
              delay,
            }
      }
    />
  );
}

function LoginBrandPanel() {
  const prefersReducedMotion = useReducedMotion();
  const tBrand = useTranslations("auth.brand");
  const tLayout = useTranslations("layout");

  return (
    <motion.aside
      className="relative flex min-h-[320px] flex-col justify-between overflow-hidden bg-[#111111] p-10 md:min-h-screen md:p-14 lg:p-20"
      initial={prefersReducedMotion ? false : "initial"}
      animate={prefersReducedMotion ? undefined : "animate"}
      variants={staggerContainer}
      aria-label={tBrand("ariaLabel")}
    >
      {/* Animated gradient */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        animate={
          prefersReducedMotion
            ? undefined
            : {
                background: [
                  "radial-gradient(ellipse 80% 60% at 20% 40%, rgba(255,90,31,0.16) 0%, transparent 55%), radial-gradient(ellipse 60% 50% at 80% 70%, rgba(255,90,31,0.08) 0%, transparent 50%)",
                  "radial-gradient(ellipse 80% 60% at 75% 35%, rgba(255,90,31,0.14) 0%, transparent 55%), radial-gradient(ellipse 60% 50% at 15% 75%, rgba(255,90,31,0.1) 0%, transparent 50%)",
                  "radial-gradient(ellipse 80% 60% at 20% 40%, rgba(255,90,31,0.16) 0%, transparent 55%), radial-gradient(ellipse 60% 50% at 80% 70%, rgba(255,90,31,0.08) 0%, transparent 50%)",
                ],
              }
        }
        transition={
          prefersReducedMotion
            ? undefined
            : { duration: 14, repeat: Infinity, ease: "easeInOut" }
        }
      />

      {/* Soft blur orbs */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 -left-32 size-[28rem] rounded-full bg-[#FF5A1F]/10 blur-[100px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute right-0 bottom-0 size-80 rounded-full bg-[#FF5A1F]/6 blur-[80px]"
      />

      {/* Grid overlay */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,black_15%,transparent_75%)]"
      />

      {/* Glass layer */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 backdrop-blur-[1px]"
      />

      <FloatingShape
        delay={0}
        className="absolute top-[16%] right-[10%] size-28 rounded-full border border-white/[0.06] bg-white/[0.02] backdrop-blur-sm"
      />
      <FloatingShape
        delay={2}
        className="absolute top-[52%] right-[26%] size-[4.5rem] rotate-12 rounded-2xl border border-white/[0.05] bg-white/[0.02] backdrop-blur-sm"
      />
      <FloatingShape
        delay={1}
        className="absolute bottom-[20%] left-[6%] size-24 rounded-full border border-[#FF5A1F]/10 bg-[#FF5A1F]/5 backdrop-blur-sm"
      />

      <motion.div className="relative z-10" variants={staggerItem}>
        <div className="flex items-center gap-3">
          <BrandMark size="lg" inverted />
          <div className="min-w-0 leading-none">
            <p className="text-2xl font-bold tracking-tight text-white md:text-[1.75rem]">
              {SITE_CONFIG.name}
            </p>
            <p className="mt-2 text-xs font-medium tracking-[0.2em] text-[#A3A3A3] uppercase">
              {tLayout("productTagline")}
            </p>
          </div>
        </div>
      </motion.div>

      <motion.div
        className="relative z-10 mt-12 space-y-6 md:mt-0"
        variants={fadeIn}
      >
        <h1 className="max-w-lg text-3xl font-bold leading-[1.15] tracking-tight text-white md:text-4xl lg:text-[2.75rem] xl:text-5xl">
          {tBrand("headline")}
          <br />
          <span className="text-[#FF5A1F]">{tBrand("headlineAccent")}</span>
        </h1>
        <p className="max-w-md text-base font-normal leading-relaxed text-[#A3A3A3] md:text-lg md:leading-relaxed">
          {tBrand("description")}
        </p>
      </motion.div>

      <motion.div
        className="relative z-10 mt-12 flex items-center gap-3 md:mt-0"
        variants={staggerItem}
      >
        <div className="flex size-9 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-sm">
          <ShieldCheckIcon className="size-4 shrink-0 text-[#FF5A1F]" aria-hidden />
        </div>
        <span className="text-sm font-normal leading-snug text-[#A3A3A3]">
          {tBrand("securityNote")}
        </span>
      </motion.div>
    </motion.aside>
  );
}

export { LoginBrandPanel };
