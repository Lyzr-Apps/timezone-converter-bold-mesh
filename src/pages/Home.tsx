import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import {
  Settings,
  ArrowRight,
  RefreshCw,
  Loader2,
  Copy,
  Check,
  Mail,
  Clock,
  AlertCircle,
  ExternalLink
} from 'lucide-react'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'

// TypeScript interfaces matching REAL response schema
interface Conversion {
  original_time?: string;
  original_timezone?: string;
  converted_time?: string;
  converted_timezone?: string;
  date_context?: string;
  email_subject?: string;
  sender?: string;
  time_snippet?: string;
}

interface EmailContext {
  emails_scanned: number;
  times_found: number;
  email_subjects: string[];
}

interface AgentResult {
  conversion_type: string;
  conversions: Conversion[];
  email_context?: EmailContext;
  summary: string;
}

interface AgentResponse extends NormalizedAgentResponse {
  result: AgentResult;
}

// Agent ID from workflow.json
const AGENT_ID = "69684f9bf038ff7259fe2fdd"

// Timezone data grouped by region
const TIMEZONE_GROUPS = {
  "North America": [
    { value: "EST", label: "Eastern (EST/EDT)" },
    { value: "CST", label: "Central (CST/CDT)" },
    { value: "MST", label: "Mountain (MST/MDT)" },
    { value: "PST", label: "Pacific (PST/PDT)" },
    { value: "AKST", label: "Alaska (AKST)" },
    { value: "HST", label: "Hawaii (HST)" }
  ],
  "Europe": [
    { value: "GMT", label: "London (GMT/BST)" },
    { value: "CET", label: "Central Europe (CET/CEST)" },
    { value: "EET", label: "Eastern Europe (EET/EEST)" }
  ],
  "Asia": [
    { value: "IST", label: "India (IST)" },
    { value: "CST_CHINA", label: "China (CST)" },
    { value: "JST", label: "Japan (JST)" },
    { value: "KST", label: "Korea (KST)" },
    { value: "SGT", label: "Singapore (SGT)" }
  ],
  "Australia": [
    { value: "AEST", label: "Sydney (AEST/AEDT)" },
    { value: "ACST", label: "Adelaide (ACST/ACDT)" },
    { value: "AWST", label: "Perth (AWST)" }
  ],
  "Other": [
    { value: "UTC", label: "UTC" }
  ]
}

// Header component
function AppHeader({ onSettingsClick }: { onSettingsClick: () => void }) {
  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#1E3A5F] flex items-center justify-center">
            <Clock className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#1E3A5F]">TimeZone Converter</h1>
            <p className="text-xs text-gray-500">Convert times across the globe</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onSettingsClick}
          className="text-gray-600 hover:text-[#1E3A5F]"
        >
          <Settings className="w-5 h-5" />
        </Button>
      </div>
    </header>
  )
}

// Quick Convert Tab
function QuickConvertTab({ preferredTimezone }: { preferredTimezone: string }) {
  const [timeInput, setTimeInput] = useState('')
  const [sourceTimezone, setSourceTimezone] = useState('EST')
  const [targetTimezone, setTargetTimezone] = useState(preferredTimezone)
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState<AgentResponse | null>(null)
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)

  const handleSwapTimezones = () => {
    const temp = sourceTimezone
    setSourceTimezone(targetTimezone)
    setTargetTimezone(temp)
  }

  const handleConvert = async () => {
    if (!timeInput.trim()) return

    setLoading(true)
    setResponse(null)

    try {
      const message = `Convert ${timeInput} from ${sourceTimezone} to ${targetTimezone}`
      const result = await callAIAgent(message, AGENT_ID)

      if (result.success) {
        setResponse(result.response as AgentResponse)
      }
    } catch (error) {
      console.error('Conversion error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text)
    setCopiedIndex(index)
    setTimeout(() => setCopiedIndex(null), 2000)
  }

  return (
    <div className="space-y-6">
      {/* Input Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-[#1E3A5F]">Quick Time Conversion</CardTitle>
          <CardDescription>Enter a time and select timezones to convert</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Time Input */}
          <div className="space-y-2">
            <Label htmlFor="time-input" className="text-gray-700">Time</Label>
            <Input
              id="time-input"
              placeholder="Enter time (e.g., 3:30 PM, 15:30, 2:00 PM EST)"
              value={timeInput}
              onChange={(e) => setTimeInput(e.target.value)}
              className="border-gray-300"
            />
          </div>

          {/* Timezone Selectors */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr,auto,1fr] gap-4 items-end">
            {/* Source Timezone */}
            <div className="space-y-2">
              <Label htmlFor="source-tz" className="text-gray-700">From Timezone</Label>
              <Select value={sourceTimezone} onValueChange={setSourceTimezone}>
                <SelectTrigger id="source-tz" className="border-gray-300">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(TIMEZONE_GROUPS).map(([region, timezones]) => (
                    <div key={region}>
                      <div className="px-2 py-1.5 text-xs font-semibold text-gray-500">{region}</div>
                      {timezones.map((tz) => (
                        <SelectItem key={tz.value} value={tz.value}>
                          {tz.label}
                        </SelectItem>
                      ))}
                    </div>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Swap Button */}
            <Button
              variant="outline"
              size="icon"
              onClick={handleSwapTimezones}
              className="mb-0 border-gray-300 hover:bg-gray-50"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>

            {/* Target Timezone */}
            <div className="space-y-2">
              <Label htmlFor="target-tz" className="text-gray-700">To Timezone</Label>
              <Select value={targetTimezone} onValueChange={setTargetTimezone}>
                <SelectTrigger id="target-tz" className="border-gray-300">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(TIMEZONE_GROUPS).map(([region, timezones]) => (
                    <div key={region}>
                      <div className="px-2 py-1.5 text-xs font-semibold text-gray-500">{region}</div>
                      {timezones.map((tz) => (
                        <SelectItem key={tz.value} value={tz.value}>
                          {tz.label}
                        </SelectItem>
                      ))}
                    </div>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Convert Button */}
          <Button
            onClick={handleConvert}
            disabled={loading || !timeInput.trim()}
            className="w-full bg-[#1E3A5F] hover:bg-[#2a5280] text-white"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Converting...
              </>
            ) : (
              <>
                Convert
                <ArrowRight className="w-4 h-4 ml-2" />
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Results Section */}
      {response && (
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F]">Conversion Results</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {response.status === 'error' ? (
              <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
                <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
                <div>
                  <p className="font-medium text-red-900">Conversion Error</p>
                  <p className="text-sm text-red-700 mt-1">{response.result.summary}</p>
                </div>
              </div>
            ) : response.result.conversions && response.result.conversions.length > 0 ? (
              response.result.conversions.map((conv, index) => (
                <div key={index} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="font-mono text-lg font-semibold text-gray-900">
                        {conv.original_time}
                        {conv.original_timezone && (
                          <span className="ml-2 text-sm font-normal text-gray-600">
                            {conv.original_timezone}
                          </span>
                        )}
                      </div>
                    </div>

                    <ArrowRight className="w-5 h-5 text-gray-400 flex-shrink-0" />

                    <div className="flex-1">
                      <div className="font-mono text-lg font-semibold text-[#1E3A5F]">
                        {conv.converted_time}
                        {conv.converted_timezone && (
                          <span className="ml-2 text-sm font-normal text-gray-600">
                            {conv.converted_timezone}
                          </span>
                        )}
                      </div>
                      {conv.date_context && (
                        <p className="text-xs text-gray-500 mt-1">{conv.date_context}</p>
                      )}
                    </div>

                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleCopy(conv.converted_time || '', index)}
                      className="flex-shrink-0"
                    >
                      {copiedIndex === index ? (
                        <Check className="w-4 h-4 text-green-600" />
                      ) : (
                        <Copy className="w-4 h-4 text-gray-600" />
                      )}
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <p>{response.result.summary}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// Email Scanner Tab
function EmailScannerTab({ preferredTimezone, onSettingsClick }: { preferredTimezone: string; onSettingsClick: () => void }) {
  const [loading, setLoading] = useState(false)
  const [response, setResponse] = useState<AgentResponse | null>(null)
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)

  const handleScanEmails = async () => {
    setLoading(true)
    setResponse(null)

    try {
      const message = `Scan my recent emails for time mentions and convert to ${preferredTimezone}`
      const result = await callAIAgent(message, AGENT_ID)

      if (result.success) {
        setResponse(result.response as AgentResponse)
      }
    } catch (error) {
      console.error('Email scan error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text)
    setCopiedIndex(index)
    setTimeout(() => setCopiedIndex(null), 2000)
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-[#1E3A5F]">Email Time Scanner</CardTitle>
          <CardDescription>
            Scan your emails for time mentions and convert them to your preferred timezone
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Preferred Timezone Display */}
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
            <div>
              <p className="text-sm text-gray-600">Your Preferred Timezone</p>
              <p className="font-semibold text-gray-900">{preferredTimezone}</p>
            </div>
            <Button
              variant="link"
              onClick={onSettingsClick}
              className="text-[#1E3A5F]"
            >
              Edit
            </Button>
          </div>

          {/* Scan Button */}
          <Button
            onClick={handleScanEmails}
            disabled={loading}
            className="w-full bg-[#1E3A5F] hover:bg-[#2a5280] text-white"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Scanning Emails...
              </>
            ) : (
              <>
                <Mail className="w-4 h-4 mr-2" />
                Scan Emails
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Results Section */}
      {response && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-[#1E3A5F]">Scan Results</CardTitle>
              {response.result.email_context && (
                <div className="flex gap-2">
                  <Badge variant="outline" className="border-gray-300">
                    {response.result.email_context.emails_scanned} emails scanned
                  </Badge>
                  <Badge variant="outline" className="border-gray-300">
                    {response.result.email_context.times_found} times found
                  </Badge>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {response.status === 'error' ? (
              <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
                <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
                <div>
                  <p className="font-medium text-red-900">Scan Error</p>
                  <p className="text-sm text-red-700 mt-1">{response.result.summary}</p>
                </div>
              </div>
            ) : response.result.conversions && response.result.conversions.length > 0 ? (
              <div className="space-y-3">
                {response.result.conversions.map((conv, index) => (
                  <Card key={index} className="border-gray-200">
                    <CardContent className="pt-4">
                      {/* Email Header */}
                      <div className="mb-3">
                        <h4 className="font-semibold text-gray-900 mb-1">
                          {conv.email_subject || 'No Subject'}
                        </h4>
                        {conv.sender && (
                          <p className="text-sm text-gray-600">From: {conv.sender}</p>
                        )}
                      </div>

                      <Separator className="my-3" />

                      {/* Time Information */}
                      {conv.time_snippet && (
                        <div className="mb-3 p-2 bg-yellow-50 border-l-4 border-yellow-400">
                          <p className="text-sm text-gray-700">
                            <span className="font-medium">Detected: </span>
                            {conv.time_snippet}
                          </p>
                        </div>
                      )}

                      {/* Conversion Result */}
                      <div className="flex items-center gap-3">
                        <Badge className="bg-[#1E3A5F] hover:bg-[#2a5280] text-white">
                          <Clock className="w-3 h-3 mr-1" />
                          {conv.converted_time} {conv.converted_timezone}
                        </Badge>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCopy(conv.converted_time || '', index)}
                        >
                          {copiedIndex === index ? (
                            <>
                              <Check className="w-3 h-3 mr-1 text-green-600" />
                              <span className="text-green-600">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3 mr-1" />
                              Copy
                            </>
                          )}
                        </Button>

                        <Button variant="link" size="sm" className="ml-auto text-[#1E3A5F]">
                          View Email
                          <ExternalLink className="w-3 h-3 ml-1" />
                        </Button>
                      </div>

                      {conv.date_context && (
                        <p className="text-xs text-gray-500 mt-2">{conv.date_context}</p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <Mail className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p className="font-medium">{response.result.summary || 'No time mentions found in recent emails'}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// Settings Dialog
function SettingsDialog({
  open,
  onOpenChange,
  preferredTimezone,
  onTimezoneChange
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  preferredTimezone: string
  onTimezoneChange: (tz: string) => void
}) {
  const [tempTimezone, setTempTimezone] = useState(preferredTimezone)

  const handleSave = () => {
    onTimezoneChange(tempTimezone)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-[#1E3A5F]">Settings</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="pref-tz" className="text-gray-700">Preferred Timezone</Label>
            <Select value={tempTimezone} onValueChange={setTempTimezone}>
              <SelectTrigger id="pref-tz" className="border-gray-300">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(TIMEZONE_GROUPS).map(([region, timezones]) => (
                  <div key={region}>
                    <div className="px-2 py-1.5 text-xs font-semibold text-gray-500">{region}</div>
                    {timezones.map((tz) => (
                      <SelectItem key={tz.value} value={tz.value}>
                        {tz.label}
                      </SelectItem>
                    ))}
                  </div>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            onClick={handleSave}
            className="w-full bg-[#1E3A5F] hover:bg-[#2a5280] text-white"
          >
            Save Settings
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Main App Component
export default function Home() {
  const [preferredTimezone, setPreferredTimezone] = useState('PST')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('quick-convert')

  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader onSettingsClick={() => setSettingsOpen(true)} />

      <main className="max-w-5xl mx-auto px-6 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-2 mb-8">
            <TabsTrigger value="quick-convert" className="data-[state=active]:bg-[#1E3A5F] data-[state=active]:text-white">
              Quick Convert
            </TabsTrigger>
            <TabsTrigger value="email-scanner" className="data-[state=active]:bg-[#1E3A5F] data-[state=active]:text-white">
              Email Scanner
            </TabsTrigger>
          </TabsList>

          <TabsContent value="quick-convert">
            <QuickConvertTab preferredTimezone={preferredTimezone} />
          </TabsContent>

          <TabsContent value="email-scanner">
            <EmailScannerTab
              preferredTimezone={preferredTimezone}
              onSettingsClick={() => setSettingsOpen(true)}
            />
          </TabsContent>
        </Tabs>
      </main>

      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        preferredTimezone={preferredTimezone}
        onTimezoneChange={setPreferredTimezone}
      />
    </div>
  )
}
