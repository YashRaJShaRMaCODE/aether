import Shift from "./shift";

export const metadata = { title: "Night shift", description: "Sixty seconds on the switchboard. Put each caller through to the line that suits them." };

export default async function Night({ searchParams }: { searchParams: Promise<{ beat?: string }> }) {
  const beat = Math.min(199, Math.max(0, parseInt((await searchParams).beat ?? "", 10) || 0));
  return <div className="site red"><Shift beat={beat} /></div>;
}
