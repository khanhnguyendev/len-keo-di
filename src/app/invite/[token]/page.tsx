import { InvitePreviewClient } from "./invite-preview-client";

export default function InvitePage({ params }: { params: { token: string } }) {
  return (
    <main className="stack">
      <InvitePreviewClient token={params.token} />
    </main>
  );
}
