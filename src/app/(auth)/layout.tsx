import { Wordmark } from "@/components/notebook";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <header className="mx-auto flex h-16 w-full max-w-[1100px] items-center px-5 md:px-8">
        <Wordmark />
      </header>
      <main className="flex flex-1 items-start justify-center px-5 pt-10 pb-20 sm:pt-16">
        <div className="w-full max-w-[420px]">{children}</div>
      </main>
    </div>
  );
}
