import Diepte from "@/components/Diepte";
import Cursor from "@/components/Cursor";
import Dock from "@/components/Dock";
import Schuif from "@/components/Schuif";
import Stappen from "@/components/Stappen";
import { PullToRefresh } from "@/components/Vernieuw";

export default function Page() {
  return (
    <main>
      <Diepte />
      <Stappen />
      <Dock />
      <Schuif />
      <Cursor />
      <PullToRefresh />
    </main>
  );
}
