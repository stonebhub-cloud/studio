"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { getDatabase, ref, onValue, set } from "firebase/database";
import { addDays, format } from "date-fns";
import type { DateRange } from "react-day-picker";
import {
  Area,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer
} from "recharts"
import {
    Calendar as CalendarIcon,
    Droplets,
    Leaf,
    Thermometer,
    Download,
    Trash2,
    LogOut,
    AlertCircle,
    Loader2
} from "lucide-react";

import { getDb } from '@/lib/firebase';
import type { SensorData } from '@/lib/types';
import { exportToCsv } from '@/lib/utils';
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Logo } from "@/components/icons";
import { ChartContainer, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';

type DashboardProps = {
  projectId: string;
  onDisconnect?: () => void;
};

const chartConfig = {
  temperature: {
    label: "Temperature",
    color: "hsl(var(--chart-1))",
  },
  humidity: {
    label: "Humidity",
    color: "hsl(var(--chart-2))",
  },
  soil_moisture_percent: {
      label: "Soil Moisture",
      color: "hsl(var(--chart-3))",
  },
} satisfies ChartConfig;


const StatCard = ({ title, value, icon: Icon, unit }: { title: string, value: string | number, icon: React.ElementType, unit: string }) => (
  <Card className="rounded-2xl shadow-lg hover:shadow-primary/20 transition-shadow duration-300">
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      <Icon className="h-5 w-5 text-muted-foreground" />
    </CardHeader>
    <CardContent>
      <div className="text-3xl font-bold">{value}</div>
      <p className="text-xs text-muted-foreground">{unit}</p>
    </CardContent>
  </Card>
);

const DataChart = ({ data, dataKey, label, color }: { data: any[], dataKey: keyof typeof chartConfig, label: string, color: string }) => (
    <Card className="rounded-2xl shadow-lg col-span-1 lg:col-span-1">
      <CardHeader>
        <CardTitle>{label}</CardTitle>
      </CardHeader>
      <CardContent className="h-[250px] w-full p-0">
        <ChartContainer config={chartConfig} className="h-full w-full">
            <AreaChart data={data} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
            <defs>
                <linearGradient id={`color-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.8}/>
                <stop offset="95%" stopColor={color} stopOpacity={0}/>
                </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted))" />
            <XAxis 
                dataKey="datetime" 
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
                tickLine={false}
                axisLine={false}
            />
            <YAxis 
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => `${value}`}
            />
            <RechartsTooltip
                cursor={{ fill: 'hsla(var(--muted), 0.5)' }}
                content={<ChartTooltipContent />}
                />
            <Area type="monotone" dataKey={dataKey} stroke={color} fillOpacity={1} fill={`url(#color-${dataKey})`} />
            </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );

export default function Dashboard({ projectId, onDisconnect }: DashboardProps) {
  const [data, setData] = useState<SensorData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const [date, setDate] = useState<DateRange | undefined>({
    from: addDays(new Date(), -7),
    to: new Date(),
  });

  useEffect(() => {
    try {
      const db = getDb(projectId);
      const dataRef = ref(db, '/');
      
      const unsubscribe = onValue(dataRef, (snapshot) => {
        const rawData = snapshot.val();
        if (rawData) {
          const processedData = Object.keys(rawData)
            .map((key) => {
              const record = rawData[key];
              const timestamp = record.timestamp;

              if (typeof timestamp !== 'number' || isNaN(timestamp)) {
                console.warn('Skipping invalid record:', record);
                return null;
              }
              
              return {
                id: key,
                ...record,
                datetime: format(new Date(timestamp), "MMM d, h:mm a"),
              }
            })
            .filter((item): item is SensorData => item !== null)
            .sort((a, b) => b.timestamp - a.timestamp);
          setData(processedData);
        } else {
          setData([]);
        }
        setLoading(false);
        setError(null);
      }, (err) => {
        console.error(err);
        setError("Failed to fetch data. Check your Firebase Project ID and database rules.");
        setLoading(false);
      });

      return () => unsubscribe();
    } catch (err) {
      console.error(err);
      setError("Failed to initialize Firebase. Check your Project ID.");
      setLoading(false);
    }
  }, [projectId]);

  const filteredData = useMemo(() => {
    if (!date?.from) return data;
    const from = date.from.getTime();
    const to = date.to ? date.to.getTime() + 86400000-1 : from + 86400000-1;
    return data.filter(d => d.timestamp >= from && d.timestamp <= to);
  }, [data, date]);

  const latestData = useMemo(() => filteredData[0] || null, [filteredData]);

  const handleExport = () => {
    const filename = `iot_hub_data_${format(new Date(), "yyyy-MM-dd_HH-mm-ss")}.csv`;
    if (exportToCsv(filteredData, filename)) {
      toast({ title: "Success", description: "Data exported successfully." });
    } else {
      toast({ variant: "destructive", title: "Error", description: "No data available to export." });
    }
  };

  const handleClearData = async () => {
    try {
      const db = getDb(projectId);
      await set(ref(db, '/'), null);
      toast({ title: "Database Cleared", description: "All data has been removed." });
    } catch (err) {
      toast({ variant: "destructive", title: "Error", description: "Failed to clear data." });
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="text-muted-foreground">Connecting to database...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background p-4">
        <Card className="max-w-lg w-full bg-destructive/10 border-destructive">
            <CardHeader className="items-center text-center">
                <AlertCircle className="h-12 w-12 text-destructive mb-2" />
                <CardTitle className="text-2xl font-bold">Connection Error</CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-4">
                <p className="text-destructive-foreground/80">{error}</p>
                {onDisconnect && (
                  <Button onClick={onDisconnect} variant="destructive">
                      <LogOut className="mr-2 h-4 w-4"/>
                      Disconnect and Try Again
                  </Button>
                )}
            </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-background/80 backdrop-blur-sm px-4 md:px-6">
        <div className="flex items-center gap-2 font-semibold">
          <Logo className="h-6 w-6 text-primary" />
          <span className="font-headline">IOT Hub</span>
        </div>
        <div className="flex w-full items-center gap-4 md:ml-auto md:gap-2 lg:gap-4">
          <div className="ml-auto flex-1 sm:flex-initial">
             <Popover>
              <PopoverTrigger asChild>
                <Button
                  id="date"
                  variant={"outline"}
                  className={cn("w-[260px] justify-start text-left font-normal", !date && "text-muted-foreground")}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date?.from ? (
                    date.to ? (
                      <>
                        {format(date.from, "LLL dd, y")} - {format(date.to, "LLL dd, y")}
                      </>
                    ) : (
                      format(date.from, "LLL dd, y")
                    )
                  ) : (
                    <span>Pick a date</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  initialFocus
                  mode="range"
                  defaultMonth={date?.from}
                  selected={date}
                  onSelect={setDate}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>
          </div>
          <Button variant="outline" size="icon" onClick={handleExport} aria-label="Export Data">
            <Download className="h-4 w-4" />
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="icon" aria-label="Clear Data">
                <Trash2 className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete all sensor data from your Firebase project.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleClearData}>Continue</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          {onDisconnect && (
            <Button variant="ghost" size="icon" onClick={onDisconnect} aria-label="Disconnect">
              <LogOut className="h-4 w-4" />
            </Button>
          )}
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard title="Temperature" value={latestData ? latestData.temperature.toFixed(1) : '--'} icon={Thermometer} unit="°C" />
          <StatCard title="Humidity" value={latestData ? latestData.humidity.toFixed(1) : '--'} icon={Droplets} unit="%" />
          <StatCard title="Soil Moisture" value={latestData ? latestData.soil_moisture_percent.toFixed(1) : '--'} icon={Leaf} unit="%" />
        </div>
        
        <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-3">
            <DataChart data={[...filteredData].reverse()} dataKey="temperature" label="Temperature (°C)" color="hsl(var(--chart-1))" />
            <DataChart data={[...filteredData].reverse()} dataKey="humidity" label="Humidity (%)" color="hsl(var(--chart-2))" />
            <DataChart data={[...filteredData].reverse()} dataKey="soil_moisture_percent" label="Soil Moisture (%)" color="hsl(var(--chart-3))" />
        </div>

        <Card className="rounded-2xl shadow-lg">
          <CardHeader>
            <CardTitle>Sensor Log</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative h-96 overflow-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-card">
                  <TableRow>
                    <TableHead>Date/Time</TableHead>
                    <TableHead className="text-right">Temp (°C)</TableHead>
                    <TableHead className="text-right">Humidity (%)</TableHead>
                    <TableHead className="text-right">Moisture (%)</TableHead>
                    <TableHead className="text-right">Moisture (Raw)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredData.length > 0 ? (
                    filteredData.map((d) => (
                      <TableRow key={d.id}>
                        <TableCell>{d.datetime}</TableCell>
                        <TableCell className="text-right">{d.temperature.toFixed(2)}</TableCell>
                        <TableCell className="text-right">{d.humidity.toFixed(2)}</TableCell>
                        <TableCell className="text-right">{d.soil_moisture_percent.toFixed(2)}</TableCell>
                        <TableCell className="text-right">{d.soil_moisture_raw}</TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center">
                        No data available for the selected period.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
