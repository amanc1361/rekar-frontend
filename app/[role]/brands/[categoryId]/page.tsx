import Link from "next/link";
import { getBrandsByCategory } from "@/lib/server/server-api";

export const revalidate = 0;

type Role = "wholesaler" | "retailer";

export default async function CategoryBrandsPage({
  params,
}: {
  params: Promise<{ role: Role; categoryId: string }>;
}) {
  const { role, categoryId } = await params;

  const data = await getBrandsByCategory(Number(categoryId)).catch(() => ({
    brands: [] as Array<{ id: number; categoryId: number; title: string }>,
    categoryTitle: undefined,
    subcategoryTitle: undefined,
  }));

  const brands = data.brands ?? [];
  const heading =
    data.subcategoryTitle || data.categoryTitle || "انتخاب برند";

  const searchBase = `/${role}/search`;

  return (
    <main className="bg-white min-h-screen">
      <div dir="rtl" className="mx-auto max-w-6xl px-4 pt-5">
        <div className="mb-5 flex items-center justify-between">
          <h1 className="text-base font-bold text-gray-800">{heading}</h1>
          {/* لینک «همهٔ محصولات این دسته» بدون فیلتر برند */}
          <Link
            href={`${searchBase}?categoryId=${categoryId}&page=1`}
            className="text-sm text-blue-600 hover:underline"
          >
            مشاهدهٔ همهٔ محصولات
          </Link>
        </div>

        {brands.length === 0 ? (
          <div className="py-16 text-center text-gray-400">
            برندی برای این دسته ثبت نشده است.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {brands.map((b) => (
              <Link
                key={b.id}
                href={`${searchBase}?categoryId=${categoryId}&brandIds=${b.id}&page=1`}
                className="group flex items-center justify-center rounded-xl border border-gray-200 bg-white px-4 py-6 text-center shadow-sm transition hover:border-blue-400 hover:shadow-md"
              >
                <span className="text-sm font-medium text-gray-700 group-hover:text-blue-600">
                  {b.title}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
