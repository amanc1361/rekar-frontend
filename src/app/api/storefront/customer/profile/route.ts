import { customerUpstream } from "@/features/shopfront/customer-server";
export async function GET(request: Request) { return customerUpstream(request, "/account/profile", { session: true }); }
