import { experimental_useProviders } from "@get-bb/plugin-sdk/app";

export function useProviderTooltip(providerId: string): string {
  const { providers } = experimental_useProviders();
  const provider = providers.find((candidate) => candidate.id === providerId);
  return `Provider: ${provider?.displayName ?? providerId}`;
}
