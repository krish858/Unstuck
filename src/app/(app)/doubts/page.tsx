"use client";

import { useEffect } from "react";
import Link from "next/link";
import { DoubtRow } from "@/components/doubt-row";
import { Empty, PageTitle, Row } from "@/components/notebook";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDoubts } from "@/stores/doubts";

const FILTERS = [
  ["all", "All"],
  ["open", "Waiting"],
  ["claimed", "Being answered"],
  ["answered", "Answered"],
  ["resolved", "Solved"],
  ["closed", "Closed"],
] as const;

export default function MyDoubtsPage() {
  const { mine, filter, setFilter, fetchMine, loadingMine } = useDoubts();
  useEffect(() => {
    fetchMine();
  }, [fetchMine]);

  return (
    <>
      <PageTitle title="My doubts">Everything you&apos;ve asked, from the moment you post it to the moment it&apos;s solved.</PageTitle>
      <Row ruled={false}>
        <Tabs value={filter} onValueChange={setFilter}>
          <TabsList>
            {FILTERS.map(([v, l]) => (
              <TabsTrigger key={v} value={v}>{l}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </Row>
      {loadingMine && !mine.length ? (
        <Row className="py-5"><Skeleton className="h-14" /></Row>
      ) : mine.length ? (
        mine.map((d) => <DoubtRow key={d._id} doubt={d} />)
      ) : (
        <Empty action={filter === "all" && <Button asChild><Link href="/doubts/new">Ask a doubt</Link></Button>}>
          {filter === "all" ? "You haven't asked anything yet." : "Nothing here right now."}
        </Empty>
      )}
    </>
  );
}
