import { useStellarXrplOverlayFlow } from './useStellarXrplOverlayFlow';

export function useStellarXrplTrustlineConfirmFlow(options: {
  onSettled: () => void;
}) {
  const flow = useStellarXrplOverlayFlow();

  function beginVerifyAfterMinerFee() {
    flow.beginTrustlineVerifyAfterMinerFee(options.onSettled);
  }

  return {
    beginVerifyAfterMinerFee,
  };
}