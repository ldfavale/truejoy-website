"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import Image from "next/image"
import { Eye, EyeOff, Loader2, UserPlus } from "lucide-react"
import { useTranslations } from "next-intl"
import { register } from "@/app/auth/actions"
import type { AuthErrorKey } from "@/lib/i18n/keys"

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false)
  const t = useTranslations()
  // Claves de mensajes: se traducen al mostrarlas
  const [error, setError] = useState<
    AuthErrorKey | "auth.register.passwordMismatch" | "auth.register.passwordTooShort" | null
  >(null)
  const [success, setSuccess] = useState<"auth.register.success" | null>(null)
  const [isPending, startTransition] = useTransition()

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    const formData = new FormData(e.currentTarget)
    const password = formData.get("password") as string
    const confirmPassword = formData.get("confirmPassword") as string

    if (password !== confirmPassword) {
      setError("auth.register.passwordMismatch")
      return
    }

    if (password.length < 6) {
      setError("auth.register.passwordTooShort")
      return
    }

    startTransition(async () => {
      const result = await register(formData)
      if ("error" in result) {
        setError(result.error)
      } else {
        setSuccess(result.success)
      }
    })
  }

  return (
    <div className="min-h-screen bg-true-beige-light flex flex-col items-center justify-center px-4 py-12">
      {/* Logo */}
      <Link href="/" className="mb-8 block">
        <div className="relative w-40 h-14">
          <Image
            src="/images/logo-truejoy.png"
            alt={t("auth.logoAlt")}
            fill
            className="object-contain"
          />
        </div>
      </Link>

      {/* Card */}
      <div className="w-full max-w-md bg-white rounded-3xl shadow-lg border border-true-beige-border/40 overflow-hidden">
        {/* Header */}
        <div className="bg-true-beige px-8 py-6 text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-white/60 mb-3">
            <UserPlus className="w-5 h-5 text-true-orange" />
          </div>
          <h1 className="text-2xl font-bold text-true-navy tracking-wide">
            {t("auth.register.title")}
          </h1>
          <p className="text-sm text-true-gray mt-1">
            {t("auth.register.subtitle")}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-8 py-8 space-y-5">
          {/* Error message */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-2xl px-4 py-3 flex items-start gap-2">
              <span className="mt-0.5 shrink-0">{t("auth.warningIcon")}</span>
              <span>{t(error)}</span>
            </div>
          )}

          {/* Success message */}
          {success && (
            <div className="bg-green-50 border border-green-200 text-green-700 text-sm rounded-2xl px-4 py-3 flex items-start gap-2">
              <span className="mt-0.5 shrink-0">{t("auth.successIcon")}</span>
              <span>{t(success)}</span>
            </div>
          )}

          {/* Name */}
          <div className="space-y-1.5">
            <label
              htmlFor="register-name"
              className="block text-sm font-semibold text-true-navy tracking-wide"
            >
              {t("auth.register.name")}
            </label>
            <input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              required
              placeholder={t("auth.register.namePlaceholder")}
              className="w-full border border-true-beige-border rounded-2xl px-4 py-2.5 text-sm text-gray-700 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-true-orange/30 focus:border-true-orange transition-colors"
            />
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <label
              htmlFor="register-email"
              className="block text-sm font-semibold text-true-navy tracking-wide"
            >
              {t("auth.email")}
            </label>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder={t("auth.emailPlaceholder")}
              className="w-full border border-true-beige-border rounded-2xl px-4 py-2.5 text-sm text-gray-700 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-true-orange/30 focus:border-true-orange transition-colors"
            />
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label
              htmlFor="register-password"
              className="block text-sm font-semibold text-true-navy tracking-wide"
            >
              {t("auth.password")}
            </label>
            <div className="relative">
              <input
                id="register-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                placeholder={t("auth.register.passwordPlaceholder")}
                className="w-full border border-true-beige-border rounded-2xl px-4 py-2.5 pr-11 text-sm text-gray-700 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-true-orange/30 focus:border-true-orange transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-true-gray hover:text-true-orange transition-colors"
                aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div className="space-y-1.5">
            <label
              htmlFor="register-confirm-password"
              className="block text-sm font-semibold text-true-navy tracking-wide"
            >
              {t("auth.register.confirmPassword")}
            </label>
            <input
              id="register-confirm-password"
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              placeholder={t("auth.register.confirmPasswordPlaceholder")}
              className="w-full border border-true-beige-border rounded-2xl px-4 py-2.5 text-sm text-gray-700 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-true-orange/30 focus:border-true-orange transition-colors"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            id="register-submit-btn"
            disabled={isPending || !!success}
            className="w-full bg-true-orange hover:bg-true-orange-hover disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-2xl py-3 text-sm tracking-wide transition-colors flex items-center justify-center gap-2 mt-2"
          >
            {isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {t("auth.register.submitting")}
              </>
            ) : (
              t("auth.register.submit")
            )}
          </button>

          {/* Login link */}
          <p className="text-center text-sm text-true-gray pt-2">
            {t("auth.register.hasAccount")}{" "}
            <Link
              href="/login"
              className="text-true-orange font-semibold hover:underline"
            >
              {t("auth.register.login")}
            </Link>
          </p>
        </form>
      </div>

      {/* Back to home */}
      <Link
        href="/"
        className="mt-6 text-sm text-true-gray hover:text-true-orange transition-colors"
      >
        {t("auth.backHome")}
      </Link>
    </div>
  )
}
