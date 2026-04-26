import { fetchJobDetail } from "@/app/actions/jobs";
import Image from "next/image";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { notFound } from "next/navigation";
import { JobDetail } from "@/types/job";

// Helper to format salary
function formatSalary(min: number, max: number): string {
  const formatNum = (num: number) => num.toLocaleString("en-US");
  return `$${formatNum(min)} - $${formatNum(max)} / month`;
}

// Helper to format time
function getTimeAgo(timestamp: number): string {
  const now = Date.now();
  const diffInSeconds = Math.floor((now - timestamp) / 1000);

  if (diffInSeconds < 60) return "just now";
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes} mins ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours} hours ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  return `${diffInDays} days ago`;
}

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let job: JobDetail | null = null;

  try {
    const res = await fetchJobDetail(id);
    if (res.success && res.data) {
      job = res.data;
    }
  } catch (error) {
    console.error("Error fetching job detail:", error);
  }

  if (!job) {
    return notFound();
  }

  return (
    <div className="min-h-screen pt-24 pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Back Button */}
      <div className="mb-6">
        <Link
          href="/jobs"
          className="inline-flex items-center text-gray-400 hover:text-white transition-colors group"
        >
          <svg
            className="w-5 h-5 mr-2 transform group-hover:-translate-x-1 transition-transform"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M10 19l-7-7m0 0l7-7m-7 7h18"
            />
          </svg>
          Back to Jobs
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Content - Left Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Header Card */}
          <div className="bg-black/30 backdrop-blur-sm border-white/10 border rounded-2xl p-6 md:p-8 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -mr-16 -mt-16"></div>

            <div className="relative z-10">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                <h1 className="text-2xl md:text-3xl font-bold text-white">
                  {job.positionName}
                </h1>
                <div className="text-xl md:text-2xl font-bold text-green-400">
                  {formatSalary(job.minSalary, job.maxSalary)}
                </div>
              </div>

              <div className="flex flex-wrap gap-3 mb-6">
                {job.tags.map((tag) => (
                  <span
                    key={tag.tagId}
                    className="px-3 py-1 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-full text-sm"
                  >
                    {tag.tagName}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-gray-400 border-t border-white/10 pt-4">
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">Cooperation:</span>
                  <span className="text-gray-300 bg-white/5 px-2 py-0.5 rounded">
                    {job.officeModeName || "Remote/On-site"}
                  </span>
                  <span className="text-gray-300 bg-white/5 px-2 py-0.5 rounded">
                    {job.workTypeName || "Full Time"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">Base:</span>
                  <span className="text-gray-300">{job.base || "Remote"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Job Description */}
          <div className="bg-black/30 backdrop-blur-sm border-white/10 border rounded-2xl p-6 md:p-8 space-y-8">
            <div>
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                Job Description
              </h2>
              <div className="prose prose-invert prose-sm max-w-none text-gray-300">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {job.content}
                </ReactMarkdown>
              </div>
            </div>

            {job.content2 && (
              <div className="border-t border-white/10 pt-6">
                <h2 className="text-lg font-semibold text-white mb-4">
                  Requirements
                </h2>
                <div className="prose prose-invert prose-sm max-w-none text-gray-300">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {job.content2}
                  </ReactMarkdown>
                </div>
              </div>
            )}

            {job.content3 && (
              <div className="border-t border-white/10 pt-6">
                <h2 className="text-lg font-semibold text-white mb-4">
                  Benefits
                </h2>
                <div className="prose prose-invert prose-sm max-w-none text-gray-300">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {job.content3}
                  </ReactMarkdown>
                </div>
              </div>
            )}

            {job.content5 && (
              <div className="border-t border-white/10 pt-6">
                <div className="prose prose-invert prose-sm max-w-none text-gray-300">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {job.content5}
                  </ReactMarkdown>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar - Right Column */}
        <div className="lg:col-span-4 space-y-6">
          {/* Company Card */}
          <div className="bg-black/30 backdrop-blur-sm border-white/10 border rounded-2xl p-6 sticky top-24">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 overflow-hidden shrink-0">
                {job.companyLogo ? (
                  <Image
                    src={job.companyLogo}
                    alt={job.company}
                    width={64}
                    height={64}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-gray-500">
                    {job.company.charAt(0)}
                  </div>
                )}
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">{job.company}</h3>
                <Link
                  href={job.companyWebsite || "#"}
                  target="_blank"
                  className="text-sm text-primary hover:underline flex items-center gap-1"
                >
                  Visit Website
                  <svg
                    className="w-3 h-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                    />
                  </svg>
                </Link>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-medium text-gray-500 mb-2">
                  Company Overview:
                </h4>
                <div className="text-sm text-gray-300 leading-relaxed line-clamp-[10] hover:line-clamp-none transition-all">
                  {job.companyIntroduction}
                </div>
              </div>

              <div className="border-t border-white/10 pt-4">
                <h4 className="text-sm font-medium text-gray-500 mb-3">
                  Contact Details:
                </h4>
                <div className="space-y-2">
                  {job.email && (
                    <div className="flex items-center gap-2 text-sm text-gray-300">
                      <svg
                        className="w-4 h-4 text-gray-500"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                        />
                      </svg>
                      <a
                        href={`mailto:${job.email}`}
                        className="hover:text-white transition-colors"
                      >
                        {job.email}
                      </a>
                    </div>
                  )}
                  {job.telegram && (
                    <div className="flex items-center gap-2 text-sm text-gray-300">
                      <svg
                        className="w-4 h-4 text-gray-500"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                      >
                        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
                      </svg>
                      <a
                        href={`https://t.me/${job.telegram}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-white transition-colors"
                      >
                        {job.telegram}
                      </a>
                    </div>
                  )}
                  {job.wechat && (
                    <div className="flex items-center gap-2 text-sm text-gray-300">
                      <span className="w-4 h-4 flex items-center justify-center text-[10px] font-bold text-gray-500 border border-gray-500 rounded-full">
                        We
                      </span>
                      <span>{job.wechat}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4">
                <Link
                  href={"/interview/reserve"}
                  target="_blank"
                  className="block w-full bg-white text-black text-center font-bold py-3 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  预约模拟面试 &gt;
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
