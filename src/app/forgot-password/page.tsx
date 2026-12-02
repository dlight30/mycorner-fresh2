import ForgotPasswordForm from "@/components/ForgotPasswordForm";
export const dynamic = "force-dynamic";
export default function Page({ searchParams }: { searchParams: { status?: string } }) {
  return <ForgotPasswordForm invalidLink={searchParams.status === "invalid"} />;
}
