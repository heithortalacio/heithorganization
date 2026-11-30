import { Suspense } from "react";
import { BoardApp } from "@/components/board/BoardApp";

export const metadata = { title: "Demonstração · Heithorganization" };

export default function DemoPage() {
  return (
    <Suspense>
      <BoardApp mode="demo" />
    </Suspense>
  );
}
