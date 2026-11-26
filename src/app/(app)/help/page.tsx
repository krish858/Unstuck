"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { DoubtRow } from "@/components/doubt-row";
import { Chip, Empty, MarginNote, PageTitle, Row, SectionHeading } from "@/components/notebook";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/stores/auth";
import { useHelper } from "@/stores/helper";
import type { FeedItem } from "@/lib/types";
import { timeAgo } from "@/lib/utils";

export default function HelpPage() {
  const me = useAuth((s) => s.me);
  const { items, loading, fetchFeed, course, setCourse, q, setQ } = useHelper();

  useEffect(() => {
    if (me) fetchFeed();
  }, [me?.helper.enabled, me?.helper.courses.join(","), fetchFeed]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!me) return <Row ruled={false} className="pt-16"><Skeleton className="h-10 w-64" /></Row>;

  return (
    <>
      <PageTitle title="Help others">
        Doubts from your courses that nobody has answered yet. The ones you&apos;re best placed to explain are at the top.
      </PageTitle>

      <HelperSettings />

      {me.helper.enabled && (
        <>
          <SectionHeading>Waiting for someone like you</SectionHeading>
          <Row ruled={false} className="pb-2">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {["", ...me.helper.courses].map((c) => (
                  <Chip key={c || "all"} active={course === c} onClick={() => setCourse(c)}>
                    {c || "All my courses"}
                  </Chip>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  fetchFeed();
                }}
                className="relative sm:w-64"
                role="search"
              >
                <MagnifyingGlass className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-pencil" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search doubts" aria-label="Search doubts" className="h-9 pl-9 text-[14.5px]" />
              </form>
            </div>
          </Row>
          {loading && !items.length ? (
            <Row className="py-5"><Skeleton className="h-14" /></Row>
          ) : items.length ? (
            items.map((d) => <FeedRow key={d._id} item={d} />)
          ) : (
            <Empty>All caught up. People usually get stuck late at night, so check back then.</Empty>
          )}
        </>
      )}
    </>
  );
}

function HelperSettings() {
  const { me, courses, updateHelper } = useAuth();
  const [picked, setPicked] = useState<string[]>(me?.helper.courses ?? []);
  const [busy, setBusy] = useState(false);
  if (!me) return null;
  const enabled = me.helper.enabled;
  const changed = picked.slice().sort().join() !== me.helper.courses.slice().sort().join();

  async function save(on: boolean) {
    setBusy(true);
    try {
      await updateHelper({ enabled: on, courses: picked, bio: me!.helper.bio });
      toast(on ? "Saved. Doubts from these courses will show up below." : "Helping is off. You won't see new doubts.");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Row margin={<MarginNote tone={enabled ? "ink" : "pencil"}>{enabled ? "helping" : "not helping"}</MarginNote>} className="border-t py-6">
      <div className="max-w-[680px]">
        <label className="flex cursor-pointer items-center justify-between gap-6">
          <span>
            <span className="block text-[17px] font-semibold text-ink">I&apos;m happy to help with doubts</span>
            <span className="block text-[14.5px] text-pencil">Only switch this on for courses you could explain to a friend.</span>
          </span>
          <Switch
            checked={enabled}
            disabled={busy || (!enabled && picked.length === 0)}
            onCheckedChange={(v) => save(v)}
            aria-label="Help with doubts"
          />
        </label>
        <div className="mt-5">
          <div className="text-[14px] font-semibold text-ink">Courses I can explain</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {courses.map((c) => {
              const on = picked.includes(c.code);
              return (
                <Chip key={c.code} active={on} onClick={() => setPicked(on ? picked.filter((p) => p !== c.code) : [...picked, c.code])}>
                  {c.code} {c.name}
                </Chip>
              );
            })}
          </div>
          {!enabled && picked.length === 0 && <p className="mt-2 text-[13.5px] text-pencil">Pick at least one course, then switch helping on.</p>}
          {enabled && changed && (
            <Button size="sm" className="mt-4" loading={busy} disabled={!picked.length} onClick={() => save(true)}>
              Save courses
            </Button>
          )}
        </div>
      </div>
    </Row>
  );
}

function fitNote(item: FeedItem) {
  if (item.mine) return <MarginNote tone="ink">yours</MarginNote>;
  if (item.status === "claimed") return <MarginNote>taken</MarginNote>;
  if (item.match >= 80) return <MarginNote tone="ink">right up your street</MarginNote>;
  if (item.match >= 55) return <MarginNote tone="ink">good fit</MarginNote>;
  return null;
}

function FeedRow({ item }: { item: FeedItem }) {
  const router = useRouter();
  const claim = useHelper((s) => s.claim);
  const [busy, setBusy] = useState(false);
  const taken = item.status === "claimed" && !item.mine;
  const why = item.reasons.slice(1).join(". ");

  return (
    <DoubtRow
      doubt={item}
      margin={fitNote(item)}
      meta={
        <>
          {item.author.name} asked {timeAgo(item.createdAt)}
          {why ? <>. {why}.</> : "."}
          {taken && <> {item.claimedBy?.name} is answering it.</>}
        </>
      }
      right={
        item.mine ? (
          <Button asChild size="sm"><Link href={`/doubts/${item._id}`}>Keep writing</Link></Button>
        ) : taken ? null : (
          <Button
            size="sm"
            variant="outline"
            loading={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await claim(item._id);
                router.push(`/doubts/${item._id}`);
              } catch (e) {
                toast.error((e as Error).message);
                setBusy(false);
              }
            }}
          >
            Claim it
          </Button>
        )
      }
    />
  );
}
