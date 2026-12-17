import { Link, createFileRoute } from "@tanstack/react-router";
import { useAtomValue } from "@effect/atom-react";
import type { ProjectConnections } from "@krak-stack/auth/admin";
import { springChartMotion } from "@krak-stack/registry/charts/motion";
import { AsyncResult } from "effect/reactivity";
import { barY, defineChart, group } from "@tanstack/charts";
import { Chart } from "@tanstack/charts/react/core";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { scaleOrdinal } from "@tanstack/charts/scales/ordinal";
import { tooltip } from "@tanstack/charts/tooltip";
import {
  Building2,
  Activity,
  FolderKanban,
  Globe2,
  KeyRound,
  KeySquare,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";

import { m } from "@/paraglide/messages";
import { TrendChart } from "@/services/admin/client/trend-chart";
import {
  dashboardStatsAtom,
  type ChartRange,
} from "@/services/admin/client/atom";
import { SidebarPageHeader } from "@krak-stack/registry/sidebar-layout";
import { StatsCard } from "@krak-stack/registry/stats-card";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/admin/")({
  component: DashboardPage,
});

type ProjectConnection = typeof ProjectConnections.Type;

const chartRanges = ["7", "14", "30", "90"] as const;

const chartRangeOptions: { value: ChartRange; label: string }[] = [
  { value: "7", label: m.admin_chart_range_7_days() },
  { value: "14", label: m.admin_chart_range_14_days() },
  { value: "30", label: m.admin_chart_range_30_days() },
  { value: "90", label: m.admin_chart_range_90_days() },
];

const isChartRange = (value: string): value is ChartRange =>
  chartRanges.some((range) => range === value);

const chartDomainMax = (dataMax: number) =>
  Math.max(1, Math.ceil(dataMax * 1.1));

function ProjectConnectionBars({
  data,
}: {
  data: ReadonlyArray<ProjectConnection>;
}) {
  const usersLabel = m.admin_project_connections_users();
  const organizationsLabel = m.admin_project_connections_organizations();
  const definition = useMemo(() => {
    const rows = data.flatMap((project) => [
      {
        projectId: project.projectId,
        projectName: project.projectName,
        connectionType: usersLabel,
        count: project.users,
      },
      {
        projectId: project.projectId,
        projectName: project.projectName,
        connectionType: organizationsLabel,
        count: project.organizations,
      },
    ]);
    const domainMax = chartDomainMax(
      Math.max(0, ...rows.map(({ count }) => count)),
    );
    const yScale = scaleLinear().domain([0, domainMax]);

    return defineChart({
      marks: [
        barY(rows, {
          x: "projectName",
          y: "count",
          z: "connectionType",
          color: "connectionType",
          key: (row) => `${row.projectId}:${row.connectionType}`,
          layout: group(),
          radius: 4,
        }),
      ],
      scales: {
        x: {
          scale: scaleBand<string>()
            .domain(data.map(({ projectName }) => projectName))
            .padding(0.1),
          grid: false,
          axis: {
            line: false,
            ticks: {
              size: 0,
              padding: 10,
            },
            tickLabels: { thin: false },
          },
        },
        y: {
          scale: yScale,
          grid: true,
          axis: {
            line: false,
            ticks: {
              values: yScale.ticks(5).filter(Number.isInteger),
              size: 0,
            },
          },
        },
      },
      color: {
        scale: scaleOrdinal<string, string>()
          .domain([usersLabel, organizationsLabel])
          .range(["var(--chart-1)", "oklch(0.78 0.09 72)"]),
      },
      focus: "group-x",
      tooltip,
    });
  }, [data, organizationsLabel, usersLabel]);

  return (
    <Chart
      ariaLabel={m.admin_project_connections_chart_title()}
      className="text-muted-foreground min-h-[300px] w-full text-xs"
      definition={definition}
      height={300}
      renderer={springChartMotion}
    />
  );
}

function DashboardPage() {
  const [chartRange, setChartRange] = useState<ChartRange>("14");
  const result = useAtomValue(dashboardStatsAtom(chartRange));
  const stats = AsyncResult.isSuccess(result) ? result.value : undefined;
  const isLoading = AsyncResult.isInitial(result);
  const error = AsyncResult.isFailure(result);

  const formatStat = (value: number | undefined) =>
    isLoading ? "..." : (value ?? 0).toLocaleString();

  return (
    <>
      <SidebarPageHeader
        title={m.admin_dashboard()}
        description={m.admin_dashboard_description()}
      />

      {error ? (
        <p className="text-destructive text-sm" role="alert">
          {m.admin_dashboard_load_error()}
        </p>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Link
              to="/admin/users"
              preload="intent"
              className="group/card-link focus-visible:ring-ring/50 min-w-0 rounded-xl outline-none focus-visible:ring-[3px]"
            >
              <StatsCard
                title={m.admin_users_title()}
                value={formatStat(stats?.totalUsers)}
                description={m.admin_registered_users()}
                icon={<Users className="text-muted-foreground" />}
              />
            </Link>
            <Link
              to="/admin/organizations"
              preload="intent"
              className="group/card-link focus-visible:ring-ring/50 min-w-0 rounded-xl outline-none focus-visible:ring-[3px]"
            >
              <StatsCard
                title={m.admin_organizations_title()}
                value={formatStat(stats?.totalOrganizations)}
                description={m.admin_registered_organizations()}
                icon={<Building2 className="text-muted-foreground" />}
              />
            </Link>
            <StatsCard
              title={m.admin_daily_active_users()}
              value={formatStat(stats?.dailyActiveUsers)}
              description={m.admin_dau_card_description()}
              icon={<Activity className="text-muted-foreground" />}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              to="/admin/projects"
              preload="intent"
              className="group/card-link focus-visible:ring-ring/50 min-w-0 rounded-xl outline-none focus-visible:ring-[3px]"
            >
              <StatsCard
                title={m.sidebar_nav_projects()}
                value={formatStat(stats?.totalProjects)}
                description={m.admin_registered_projects()}
                icon={<FolderKanban className="text-muted-foreground" />}
              />
            </Link>
            <Link
              to="/admin/projects"
              preload="intent"
              className="group/card-link focus-visible:ring-ring/50 min-w-0 rounded-xl outline-none focus-visible:ring-[3px]"
            >
              <StatsCard
                title={m.sidebar_nav_domains()}
                value={formatStat(stats?.totalDomains)}
                description={m.admin_registered_domains()}
                icon={<Globe2 className="text-muted-foreground" />}
              />
            </Link>
            <Link
              to="/admin/api-keys"
              preload="intent"
              className="group/card-link focus-visible:ring-ring/50 min-w-0 rounded-xl outline-none focus-visible:ring-[3px]"
            >
              <StatsCard
                title={m.sidebar_nav_api_keys()}
                value={formatStat(stats?.totalApiKeys)}
                description={m.admin_registered_api_keys()}
                icon={<KeySquare className="text-muted-foreground" />}
              />
            </Link>
            <Link
              to="/admin/projects"
              preload="intent"
              className="group/card-link focus-visible:ring-ring/50 min-w-0 rounded-xl outline-none focus-visible:ring-[3px]"
            >
              <StatsCard
                title={m.admin_oauth_clients()}
                value={formatStat(stats?.totalOauthClients)}
                description={m.admin_registered_clients()}
                icon={<KeyRound className="text-muted-foreground" />}
              />
            </Link>
          </div>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{m.admin_trends()}</h2>
            <Select
              items={chartRangeOptions}
              value={chartRange}
              onValueChange={(value) => {
                if (value && isChartRange(value)) setChartRange(value);
              }}
            >
              <SelectTrigger
                className="w-full sm:w-40"
                aria-label={m.admin_chart_range()}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {chartRangeOptions.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Card>
            <CardHeader>
              <CardTitle>{m.admin_dau_chart_title()}</CardTitle>
              <CardDescription>
                {m.admin_dau_chart_description()}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TrendChart
                data={stats?.dailyActiveUsersByDay ?? []}
                title={m.admin_dau_chart_title()}
                valueLabel={m.admin_daily_active_users()}
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{m.admin_signups_chart_title()}</CardTitle>
              <CardDescription>
                {m.admin_signups_chart_description()}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TrendChart
                data={stats?.signupsByDay ?? []}
                title={m.admin_signups_chart_title()}
                valueLabel={m.admin_signups()}
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{m.admin_project_connections_chart_title()}</CardTitle>
              <CardDescription>
                {m.admin_project_connections_chart_description()}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ProjectConnectionBars data={stats?.projectConnections ?? []} />
            </CardContent>
          </Card>
        </>
      )}
    </>
  );
}
