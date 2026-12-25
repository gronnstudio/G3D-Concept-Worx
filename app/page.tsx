import Diepte from "@/components/Diepte";
import Cursor from "@/components/Cursor";
import Dock from "@/components/Dock";
import Schuif from "@/components/Schuif";
import Stappen from "@/components/Stappen";
import { PullToRefresh } from "@/components/Vernieuw";

/** `?sectie=bericht`: voorstel, in de plaats van het vergelijken. */
export default async function Page({ searchParams }: { searchParams: Promise<{ sectie?: string }> }) {
  const { sectie } = await searchParams;
  return (
    <main>
      <Diepte bericht={sectie === "bericht"} />
      <Stappen />
      <Dock />
      <Schuif />
      <Cursor />
      <PullToRefresh />
    </main>
  );
}
