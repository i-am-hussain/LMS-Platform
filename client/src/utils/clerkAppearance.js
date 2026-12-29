/**
 * Clerk widget colors that match the Forma site palette.
 * Light: white surface, navy text, blue primary.
 * Dark: navy surface (#111a2e), light text, brighter blue primary.
 */
const FONT = "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif";

const PALETTES = {
  light: {
    primary: '#2557e8',
    primaryDark: '#1c44c4',
    primaryForeground: '#ffffff',
    background: '#ffffff',
    foreground: '#0f172a',
    muted: '#64748b',
    mutedBackground: '#f8fafc',
    input: '#f8fafc',
    inputForeground: '#0f172a',
    border: '#e2e8f0',
    ring: '#2557e8',
    danger: '#dc2626',
    success: '#16a34a',
    warning: '#f97316',
    neutral: '#0f172a',
    buttonShadow: '0 6px 16px rgba(37, 87, 232, 0.22)',
  },
  dark: {
    primary: '#5b84ff',
    primaryDark: '#8aa6ff',
    primaryForeground: '#ffffff',
    background: '#111a2e',
    foreground: '#f1f5f9',
    muted: '#94a3b8',
    mutedBackground: '#16213a',
    input: '#16213a',
    inputForeground: '#f1f5f9',
    border: 'rgba(226, 232, 240, 0.16)',
    ring: '#5b84ff',
    danger: '#f87171',
    success: '#4ade80',
    warning: '#fb923c',
    neutral: '#e2e8f0',
    buttonShadow: '0 6px 16px rgba(91, 132, 255, 0.24)',
  },
};

export function clerkAppearance(theme) {
  const p = theme === 'dark' ? PALETTES.dark : PALETTES.light;

  return {
    variables: {
      colorPrimary: p.primary,
      colorPrimaryForeground: p.primaryForeground,
      colorBackground: p.background,
      colorForeground: p.foreground,
      colorMuted: p.mutedBackground,
      colorMutedForeground: p.muted,
      colorInput: p.input,
      colorInputForeground: p.inputForeground,
      colorBorder: p.border,
      colorRing: p.ring,
      colorNeutral: p.neutral,
      colorDanger: p.danger,
      colorSuccess: p.success,
      colorWarning: p.warning,
      fontFamily: FONT,
      fontFamilyButtons: FONT,
      borderRadius: '10px',
      spacing: '1rem',
    },
    elements: {
      rootBox: { width: '100%' },
      cardBox: {
        width: '100%',
        maxWidth: 'none',
        background: 'transparent',
        border: 'none',
        boxShadow: 'none',
      },
      card: {
        background: 'transparent',
        border: 'none',
        boxShadow: 'none',
        padding: '0',
      },
      headerTitle: {
        color: p.foreground,
        fontFamily: FONT,
        fontWeight: 800,
        fontSize: '1.25rem',
        letterSpacing: '-0.03em',
      },
      headerSubtitle: { color: p.muted, fontFamily: FONT },
      socialButtonsBlockButton: {
        background: p.mutedBackground,
        border: `1px solid ${p.border}`,
        color: p.foreground,
        boxShadow: 'none',
      },
      socialButtonsBlockButtonText: {
        color: p.foreground,
        fontFamily: FONT,
        fontWeight: 600,
      },
      dividerLine: { background: p.border },
      dividerText: { color: p.muted },
      formFieldLabel: {
        color: p.foreground,
        fontFamily: FONT,
        fontWeight: 600,
      },
      formFieldInput: {
        background: p.input,
        border: `1px solid ${p.border}`,
        color: p.inputForeground,
        boxShadow: 'none',
        fontFamily: FONT,
      },
      formFieldInputShowPasswordButton: { color: p.muted },
      formFieldHintText: { color: p.muted },
      formFieldErrorText: { color: p.danger },
      formButtonPrimary: {
        background: p.primary,
        color: p.primaryForeground,
        boxShadow: p.buttonShadow,
        fontFamily: FONT,
        fontWeight: 650,
        textTransform: 'none',
      },
      formButtonReset: { color: p.foreground },
      footer: { background: 'transparent' },
      footerAction: { background: 'transparent' },
      footerActionText: { color: p.muted },
      footerActionLink: { color: p.primaryDark, fontWeight: 650 },
      formResendCodeLink: { color: p.primaryDark },
      identityPreviewEditButton: { color: p.primaryDark },
      otpCodeFieldInput: {
        background: p.input,
        border: `1px solid ${p.border}`,
        color: p.inputForeground,
      },
      alternativeMethodsBlockButton: {
        background: p.mutedBackground,
        border: `1px solid ${p.border}`,
        color: p.foreground,
      },
      alert: {
        background: p.mutedBackground,
        border: `1px solid ${p.border}`,
      },
      alertText: { color: p.foreground },
      lastAuthenticationStrategyBadge: {
        background: p.mutedBackground,
        color: p.muted,
      },
    },
  };
}
