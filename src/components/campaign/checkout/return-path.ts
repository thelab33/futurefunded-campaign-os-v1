/** Exact return paths only. The local fixture remains server-gated and test-only. */
export function validGiftReturnPath(path:string,slug:string,mode:"test"|"live") {
 return path===`/c/${slug}/gift` || (mode==="test"&&slug==="futurefunded-sandbox"&&path==="/sandbox-payment-test");
}
