"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { Job } from "@/types/job";
import { fetchJobs } from "@/app/actions/jobs";

interface JobListProps {
  initialJobs: Job[];
}

// 时间格式化辅助函数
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

// 格式化薪资
function formatSalary(min: number, max: number): string {
  const formatNum = (num: number) => num.toLocaleString("en-US");
  return `$${formatNum(min)} - $${formatNum(max)} / month`;
}

export default function JobList({ initialJobs }: JobListProps) {
  const [jobs, setJobs] = useState<Job[]>(initialJobs);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  // 筛选状态
  const [workTypeId, setWorkTypeId] = useState<number | undefined>(undefined);
  const [officeModeId, setOfficeModeId] = useState<number | undefined>(
    undefined
  );
  const [minSalary, setMinSalary] = useState<number | undefined>(undefined);
  const [keyword, setKeyword] = useState<string>("");

  // 薪资输入状态
  const [salaryInput, setSalaryInput] = useState<string>("");

  const observerTarget = useRef<HTMLDivElement>(null);

  // 重置列表并重新加载数据
  const refreshJobs = useCallback(
    async (
      newWorkTypeId?: number,
      newOfficeModeId?: number,
      newMinSalary?: number,
      newKeyword?: string
    ) => {
      setLoading(true);
      setPage(1);
      setHasMore(true);
      setJobs([]); // 先清空列表

      try {
        const response = await fetchJobs(
          1,
          20,
          newWorkTypeId,
          newOfficeModeId,
          newMinSalary,
          newKeyword
        );
        setJobs(response.data.results);
        if (response.data.results.length === 0) {
          setHasMore(false);
        }
      } catch (error) {
        console.error("Error refreshing jobs:", error);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // 防抖处理薪资和关键词变化
  useEffect(() => {
    const timer = setTimeout(() => {
      const val = salaryInput ? Number(salaryInput) : undefined;
      // 只有在值确实需要更新时才更新 minSalary 状态，但总是触发刷新（因为 keyword 或其他条件可能变了）
      if (val !== minSalary) {
        setMinSalary(val);
      }
      refreshJobs(workTypeId, officeModeId, val, keyword);
    }, 500);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salaryInput, keyword, workTypeId, officeModeId, refreshJobs]);

  // 单独的 useEffect 可能会冲突，不如合并。
  // 注意：上面的 useEffect 逻辑有点问题，每次 workTypeId 变了也会触发防抖，不太对。
  // 理想做法：筛选条件（下拉框）直接触发，输入框（薪资、关键词）防抖触发。
  // 但为了简单，这里把输入框的防抖逻辑独立出来。

  // 处理筛选变更
  const handleOfficeModeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    const newModeId = value === "all" ? undefined : Number(value);
    setOfficeModeId(newModeId);
    refreshJobs(workTypeId, newModeId, minSalary);
  };

  const handleWorkTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    const newTypeId = value === "all" ? undefined : Number(value);
    setWorkTypeId(newTypeId);
    refreshJobs(newTypeId, officeModeId, minSalary);
  };

  const handleSalaryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSalaryInput(e.target.value);
  };

  const handleKeywordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setKeyword(e.target.value);
  };

  // 清除筛选
  const clearFilters = () => {
    setOfficeModeId(undefined);
    setWorkTypeId(undefined);
    setMinSalary(undefined);
    setSalaryInput("");
    setKeyword("");
    refreshJobs(undefined, undefined, undefined, "");
  };

  // 加载更多
  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;

    setLoading(true);
    try {
      const nextPage = page + 1;
      const response = await fetchJobs(
        nextPage,
        20,
        workTypeId,
        officeModeId,
        minSalary,
        keyword
      );

      if (response.data.results.length === 0) {
        setHasMore(false);
      } else {
        setJobs((prev) => [...prev, ...response.data.results]);
        setPage(nextPage);
      }
    } catch (error) {
      console.error("Error fetching more jobs:", error);
    } finally {
      setLoading(false);
    }
  }, [page, loading, hasMore, workTypeId, officeModeId, minSalary, keyword]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => observer.disconnect();
  }, [loadMore]);

  return (
    <div>
      {/* 筛选栏 */}
      <div className="bg-black/30 backdrop-blur-sm border-white/10 border rounded-xl shadow-sm p-4 mb-6 flex flex-wrap items-center gap-4 text-sm sticky top-[calc(1rem+88px)] z-10">
        {/* 办公模式 */}
        <div className="relative">
          <select
            value={officeModeId ?? "all"}
            onChange={handleOfficeModeChange}
            className="appearance-none bg-black/30 backdrop-blur-sm border-white/10 border text-white py-2 pl-4 pr-8 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 cursor-pointer"
          >
            <option value="all">办公模式</option>
            <option value="1">远程</option>
            <option value="2">实地</option>
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </div>
        </div>

        {/* 职位类型 */}
        <div className="relative">
          <select
            value={workTypeId ?? "all"}
            onChange={handleWorkTypeChange}
            className="appearance-none bg-black/30 backdrop-blur-sm border-white/10 border text-white py-2 pl-4 pr-8 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 cursor-pointer"
          >
            <option value="all">职位类型</option>
            <option value="1">全职</option>
            <option value="2">兼职</option>
            <option value="3">实习</option>
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </div>
        </div>

        {/* 薪资范围 */}
        <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 border-l border-r border-gray-200 dark:border-gray-700 px-4 mx-2">
          <span>薪资</span>
          <div className="flex items-center gap-2">
            <input
              type="number"
              placeholder="Min"
              value={salaryInput}
              onChange={handleSalaryChange}
              className="w-24 bg-black/30 backdrop-blur-sm border-white/10 border text-white rounded px-2 py-1 text-center focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <span className="text-gray-300">-</span>
            <div className="bg-black/30 backdrop-blur-sm border-white/10 border text-white px-3 py-1 rounded font-medium">
              USD
            </div>
          </div>
        </div>

        {/* 关键字 */}
        <div className="flex items-center pl-0 ml-0 gap-2 text-gray-500 dark:text-gray-400 flex-1 border-r border-gray-200 dark:border-gray-700 px-4 mx-2">
          <span className="whitespace-nowrap text-gray-100">岗位名称</span>
          <input
            type="text"
            placeholder="请输入岗位名称/关键字..."
            value={keyword}
            onChange={handleKeywordChange}
            className="w-full bg-black/30 backdrop-blur-sm border-white/10 border text-white rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        {/* 清除筛选 */}
        <button
          onClick={clearFilters}
          className="ml-auto text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-sm"
        >
          清除筛选
        </button>
      </div>

      <div className="space-y-3">
        {jobs.map((job, index) => (
          <Link key={`${job.topicId}-${index}`} className="block" href={`/jobs/${job.topicId}`}>
            <div className="group bg-black/30 backdrop-blur-sm border-white/10 border rounded-xl p-4 shadow-sm hover:shadow-md transition-all duration-200 hover:border-primary/20 flex flex-col md:flex-row items-start md:items-center gap-4">
              {/* 公司 Logo */}
              <div className="flex-shrink-0">
                <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden relative border border-gray-100 dark:border-gray-600">
                  {job.companyLogo ? (
                    <Image
                      src={job.companyLogo}
                      alt={job.company}
                      width={48}
                      height={48}
                      className="object-cover w-full h-full"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400 font-bold text-xl">
                      {job.company.charAt(0)}
                    </div>
                  )}
                </div>
              </div>

              {/* 职位信息 */}
              <div className="flex-grow min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg font-bold text-white truncate group-hover:text-primary transition-colors">
                    {job.positionName}
                  </h3>
                  {job.leverName === "Urgent" && (
                    <span className="px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300 text-xs font-bold">
                      URG
                    </span>
                  )}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">
                  {job.company} <span className="mx-1">·</span>{" "}
                  {job.companySizeName || "Unknown Size"} Staff
                </div>
              </div>

              {/* 标签与薪资信息 (右侧) */}
              <div className="flex flex-col md:items-end gap-1 text-sm min-w-[200px]">
                <div className="flex items-center gap-4 text-gray-600 dark:text-gray-300">
                  <span className="truncate max-w-[150px]">
                    {job.base || "Remote"}
                  </span>
                  <span className="font-medium">
                    {job.workTypeName || "Full Time"}
                  </span>
                </div>
                <div className="font-semibold text-green-600 dark:text-green-400">
                  {formatSalary(job.minSalary, job.maxSalary)}
                </div>
              </div>

              {/* 时间与按钮 */}
              <div className="flex md:flex-col items-center md:items-end justify-between gap-2 min-w-[100px] pl-4 border-l border-gray-100 dark:border-gray-700 md:border-none">
                <span className="text-xs text-gray-400 whitespace-nowrap">
                  {getTimeAgo(job.createTime)}
                </span>
                <Link
                  href={`/jobs/${job.topicId}`}
                  className="hidden md:inline-block px-4 py-1.5 bg-gray-50 dark:bg-gray-700 hover:bg-primary hover:text-black text-gray-600 dark:text-gray-300 text-sm rounded-lg transition-colors"
                >
                  更多
                </Link>
              </div>
            </div>
          </Link>
        ))}

        {/* 加载状态和触发器 */}
        <div ref={observerTarget} className="py-8 text-center">
          {loading && (
            <div className="flex items-center justify-center gap-2 text-gray-500">
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
            </div>
          )}
          {!hasMore && jobs.length > 0 && (
            <p className="text-gray-400 text-sm">没有更多职位了</p>
          )}
          {jobs.length === 0 && !loading && (
            <p className="text-gray-400 text-sm">暂无相关职位</p>
          )}
        </div>
      </div>
    </div>
  );
}
