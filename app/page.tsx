import Diepte from "@/components/Diepte";
import Cursor from "@/components/Cursor";
import Dock from "@/components/Dock";
import Schuif from "@/components/Schuif";
import Stappen from "@/components/Stappen";
import { PullToRefresh } from "@/components/Vernieuw";

/** `?hero=2`: voorstel voor een nieuwe opening, naast de huidige. */
export default async function Page({ searchParams }: { searchParams: Promise<{ hero?: string }> }) {
  const boven = (await searchParams).hero === "2";
  return (
    <main>
      <Diepte boven={boven} />
      <Stappen />
      <Dock />
      <Schuif />
      <Cursor />
      <PullToRefresh />
    </main>
  );
}
