/** Clerk widget colors that match the Forma dark theme. */
export function clerkAppearance(theme) {
  if (theme !== 'dark') return undefined;
  return {
    variables: {
      colorPrimary: '#c7e84c',
      colorBackground: '#12201b',
      colorText: '#e7efe9',
      colorTextSecondary: '#9bb0a6',
      colorInputBackground: '#0f1c17',
      colorInputText: '#e7efe9',
      colorNeutral: '#e7efe9',
    },
  };
}
