'use client';

import { useQuery } from '@tanstack/react-query';
import { leadsAPI } from '@/lib/api-client';
import { useParams } from 'next/navigation';
import { Loader2, Mail, Phone, Building2, Briefcase, Calendar, Star, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function LeadDetailPage() {
  const params = useParams();
  const leadId = params.id as string;

  const { data, isLoading } = useQuery({
    queryKey: ['lead', leadId],
    queryFn: () => leadsAPI.getLead(leadId),
  });

  const lead = data?.data?.data;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 text-lg">Lead not found</p>
        <Link href="/leads" className="text-blue-600 hover:text-blue-700 mt-4 inline-block">
          ← Back to Leads
        </Link>
      </div>
    );
  }

  const statusColors: Record<string, string> = {
    NEW: 'bg-blue-100 text-blue-800',
    CONTACTED: 'bg-yellow-100 text-yellow-800',
    QUALIFIED: 'bg-green-100 text-green-800',
    PROPOSAL: 'bg-purple-100 text-purple-800',
    NEGOTIATION: 'bg-orange-100 text-orange-800',
    WON: 'bg-emerald-100 text-emerald-800',
    LOST: 'bg-red-100 text-red-800',
    UNQUALIFIED: 'bg-gray-100 text-gray-800',
  };

  const priorityColors: Record<string, string> = {
    LOW: 'text-gray-500',
    MEDIUM: 'text-yellow-500',
    HIGH: 'text-orange-500',
    URGENT: 'text-red-500',
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <Link 
          href="/leads" 
          className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Leads
        </Link>
        
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {lead.firstName} {lead.lastName}
            </h1>
            <p className="text-gray-600 mt-1">Lead Details</p>
          </div>
          
          <div className="flex gap-3">
            <span className={`px-4 py-2 text-sm font-semibold rounded-full ${statusColors[lead.status]}`}>
              {lead.status}
            </span>
            <span className={`px-4 py-2 text-sm font-semibold rounded-full border-2 ${priorityColors[lead.priority]}`}>
              {lead.priority}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Contact Information */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <h2 className="text-xl font-semibold mb-4">Contact Information</h2>
            
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-600">Email</p>
                  <a href={`mailto:${lead.email}`} className="font-medium text-blue-600 hover:text-blue-700">
                    {lead.email}
                  </a>
                </div>
              </div>

              {lead.phone && (
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-600">Phone</p>
                    <a href={`tel:${lead.phone}`} className="font-medium text-blue-600 hover:text-blue-700">
                      {lead.phone}
                    </a>
                  </div>
                </div>
              )}

              {lead.company && (
                <div className="flex items-center gap-3">
                  <Building2 className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-600">Company</p>
                    <p className="font-medium">{lead.company}</p>
                  </div>
                </div>
              )}

              {lead.jobTitle && (
                <div className="flex items-center gap-3">
                  <Briefcase className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-600">Job Title</p>
                    <p className="font-medium">{lead.jobTitle}</p>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-600">Created</p>
                  <p className="font-medium">
                    {new Date(lead.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* AI Summary */}
          {lead.aiSummary && (
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-200">
              <h2 className="text-xl font-semibold mb-3 flex items-center gap-2">
                <Star className="w-5 h-5 text-blue-600" />
                AI Analysis
              </h2>
              <p className="text-gray-700 leading-relaxed">{lead.aiSummary}</p>
              
              {lead.sentiment && (
                <div className="mt-4 flex items-center gap-2">
                  <span className="text-sm text-gray-600">Sentiment:</span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    lead.sentiment === 'positive' ? 'bg-green-100 text-green-800' :
                    lead.sentiment === 'negative' ? 'bg-red-100 text-red-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {lead.sentiment.charAt(0).toUpperCase() + lead.sentiment.slice(1)}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Enriched Company Data */}
          {lead.enrichedData && (
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h2 className="text-xl font-semibold mb-4">Company Information</h2>
              <div className="grid grid-cols-2 gap-4">
                {lead.enrichedData.industry && (
                  <div>
                    <p className="text-sm text-gray-600">Industry</p>
                    <p className="font-medium">{lead.enrichedData.industry}</p>
                  </div>
                )}
                {lead.enrichedData.size && (
                  <div>
                    <p className="text-sm text-gray-600">Company Size</p>
                    <p className="font-medium">{lead.enrichedData.size}</p>
                  </div>
                )}
                {lead.enrichedData.location && (
                  <div>
                    <p className="text-sm text-gray-600">Location</p>
                    <p className="font-medium">{lead.enrichedData.location}</p>
                  </div>
                )}
                {lead.enrichedData.domain && (
                  <div>
                    <p className="text-sm text-gray-600">Website</p>
                    <a 
                      href={`https://${lead.enrichedData.domain}`} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="font-medium text-blue-600 hover:text-blue-700"
                    >
                      {lead.enrichedData.domain}
                    </a>
                  </div>
                )}
              </div>
              {lead.enrichedData.description && (
                <div className="mt-4">
                  <p className="text-sm text-gray-600 mb-2">Description</p>
                  <p className="text-gray-700">{lead.enrichedData.description}</p>
                </div>
              )}
            </div>
          )}

          {/* Activity Timeline */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <h2 className="text-xl font-semibold mb-4">Activity Timeline</h2>
            
            {lead.activities && lead.activities.length > 0 ? (
              <div className="space-y-4">
                {lead.activities.slice(0, 10).map((activity: any) => (
                  <div key={activity.id} className="flex gap-4 border-l-2 border-gray-200 pl-4">
                    <div className="flex-shrink-0 w-2 h-2 mt-2 rounded-full bg-blue-600 -ml-5"></div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{activity.description}</p>
                      {activity.user && (
                        <p className="text-sm text-gray-500">
                          by {activity.user.firstName} {activity.user.lastName}
                        </p>
                      )}
                      <p className="text-sm text-gray-400">
                        {new Date(activity.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500">No activity yet</p>
            )}
          </div>

          {/* Comments */}
          {lead.comments && lead.comments.length > 0 && (
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <h2 className="text-xl font-semibold mb-4">Comments</h2>
              
              <div className="space-y-4">
                {lead.comments.map((comment: any) => (
                  <div key={comment.id} className="border-l-4 border-blue-500 pl-4 py-2">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-medium text-gray-900">
                        {comment.user.firstName} {comment.user.lastName}
                      </span>
                      {comment.isInternal && (
                        <span className="px-2 py-0.5 bg-yellow-100 text-yellow-800 text-xs font-medium rounded">
                          Internal
                        </span>
                      )}
                    </div>
                    <p className="text-gray-700">{comment.content}</p>
                    <p className="text-sm text-gray-400 mt-1">
                      {new Date(comment.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* AI Score */}
          {lead.aiScore !== null && lead.aiScore !== undefined && (
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 text-center">
              <p className="text-sm text-gray-600 mb-2">AI Lead Score</p>
              <div className={`text-5xl font-bold mb-2 ${
                lead.aiScore >= 80 ? 'text-green-600' :
                lead.aiScore >= 60 ? 'text-blue-600' :
                lead.aiScore >= 40 ? 'text-yellow-600' :
                'text-red-600'
              }`}>
                {Math.round(lead.aiScore)}
              </div>
              <p className="text-sm text-gray-500">out of 100</p>
              
              {/* Score Bar */}
              <div className="mt-4 w-full bg-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full ${
                    lead.aiScore >= 80 ? 'bg-green-600' :
                    lead.aiScore >= 60 ? 'bg-blue-600' :
                    lead.aiScore >= 40 ? 'bg-yellow-600' :
                    'bg-red-600'
                  }`}
                  style={{ width: `${lead.aiScore}%` }}
                ></div>
              </div>
            </div>
          )}

          {/* Source */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <p className="text-sm text-gray-600 mb-3">Source</p>
            <p className="text-lg font-semibold">{lead.source.replace('_', ' ')}</p>
          </div>

          {/* Assigned To */}
          {lead.assignedTo && (
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <p className="text-sm text-gray-600 mb-3">Assigned To</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold">
                  {lead.assignedTo.firstName[0]}{lead.assignedTo.lastName[0]}
                </div>
                <div>
                  <p className="font-medium">
                    {lead.assignedTo.firstName} {lead.assignedTo.lastName}
                  </p>
                  <p className="text-sm text-gray-500">{lead.assignedTo.email}</p>
                </div>
              </div>
            </div>
          )}

          {/* Tags */}
          {lead.tags && lead.tags.length > 0 && (
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <p className="text-sm text-gray-600 mb-3">Tags</p>
              <div className="flex flex-wrap gap-2">
                {lead.tags.map((tagRelation: any) => (
                  <span 
                    key={tagRelation.tag.id}
                    className="px-3 py-1 rounded-full text-sm font-medium"
                    style={{ 
                      backgroundColor: tagRelation.tag.color ? `${tagRelation.tag.color}20` : '#e5e7eb',
                      color: tagRelation.tag.color || '#374151'
                    }}
                  >
                    {tagRelation.tag.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Lead Info */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
            <h3 className="font-semibold mb-4">Lead Information</h3>
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-gray-600">Created</p>
                <p className="font-medium">{new Date(lead.createdAt).toLocaleDateString()}</p>
              </div>
              <div>
                <p className="text-gray-600">Last Updated</p>
                <p className="font-medium">{new Date(lead.updatedAt).toLocaleDateString()}</p>
              </div>
              {lead.enrichedAt && (
                <div>
                  <p className="text-gray-600">AI Processed</p>
                  <p className="font-medium">{new Date(lead.enrichedAt).toLocaleDateString()}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}