import { ModerationSectionLayout, ModerationEmployerDetailsPage } from "@/features/moderation/sections/sections";
export const instant = false;
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;return <ModerationSectionLayout><ModerationEmployerDetailsPage id={id} /></ModerationSectionLayout>}
