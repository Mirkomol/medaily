import createMiddleware from "next-intl/middleware";
import { routing } from "./shared/i18n/routing";

export default createMiddleware(routing);

export const config = {
  // API, Next.js ichki yöllari va nuqtali fayl nomlaridan tashqari hammasi.
  matcher: "/((?!api|_next|.*\\..*).*)",
};
