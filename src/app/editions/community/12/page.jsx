import Density123 from "../../../../components/home/Density123";
import "../../../../components/home/Density123.css";
import { FlagshipHome121 } from "../../../../components/home/FlagshipHome121";

export const metadata = {
  title: "FutureFunded — Uplift Enterprise",
  robots: {index:false,follow:false}
};

export default function Page() {
  return (
    <div className="edition-shell-12 density123" data-density="balanced">
      <Density123 />
      <FlagshipHome121
        direction="03"
        initialExample="arts"
      />
    </div>
  );
}
