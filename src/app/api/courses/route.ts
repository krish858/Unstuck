import { ok, route } from "@/lib/http";
import { listCourses } from "@/services/doubt.service";

export const GET = route(async () => ok(await listCourses()));
