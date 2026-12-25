
import { SignatureHome120 } from "../../../components/home/SignatureHome120";

export const metadata = {
  title: "FutureFunded — Signature Platform",
  robots: { index: false, follow: false }
};

export default function Page() {
  return (
    <SignatureHome120
      direction="03"
      initialExample="arts"
    />
  );
}
