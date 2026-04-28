// apps/api/src/modules/ai/enrichment.service.ts
import axios from 'axios';
import { logger } from '../../utils/logger';

interface CompanyInfo {
  name: string;
  domain?: string;
  industry?: string;
  size?: string;
  location?: string;
  description?: string;
  linkedin?: string;
  twitter?: string;
}

export class EnrichmentService {
  async enrichCompanyInfo(companyName: string, domain?: string): Promise<CompanyInfo | null> {
    try {
      // If you have Clearbit API key
      if (process.env.CLEARBIT_API_KEY && domain) {
        return await this.enrichWithClearbit(domain);
      }

      // Fallback to basic enrichment
      return await this.basicEnrichment(companyName);
    } catch (error) {
      logger.error('Company enrichment error:', error);
      return null;
    }
  }

  private async enrichWithClearbit(domain: string): Promise<CompanyInfo | null> {
    try {
      const response = await axios.get(
        `https://company.clearbit.com/v2/companies/find?domain=${domain}`,
        {
          headers: {
            Authorization: `Bearer ${process.env.CLEARBIT_API_KEY}`,
          },
          timeout: 5000,
        }
      );

      const data = response.data;
      return {
        name: data.name,
        domain: data.domain,
        industry: data.category?.industry,
        size: data.metrics?.employees,
        location: `${data.geo?.city}, ${data.geo?.country}`,
        description: data.description,
        linkedin: data.linkedin?.handle,
        twitter: data.twitter?.handle,
      };
    } catch (error) {
      logger.warn('Clearbit enrichment failed:', error);
      return null;
    }
  }

  private async basicEnrichment(companyName: string): Promise<CompanyInfo | null> {
    // Basic enrichment without external API
    return {
      name: companyName,
      domain: this.guessCompanyDomain(companyName),
    };
  }

  private guessCompanyDomain(companyName: string): string {
    // Simple domain guessing
    return companyName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .concat('.com');
  }

  async validateEmail(email: string): Promise<{ valid: boolean; reason?: string }> {
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return { valid: false, reason: 'Invalid format' };
    }

    // Check for common disposable domains
    const disposableDomains = ['tempmail.com', 'guerrillamail.com', '10minutemail.com'];
    const domain = email.split('@')[1];
    if (disposableDomains.includes(domain)) {
      return { valid: false, reason: 'Disposable email' };
    }

    // If you have Hunter.io API key
    if (process.env.HUNTER_IO_API_KEY) {
      try {
        const response = await axios.get(
          `https://api.hunter.io/v2/email-verifier?email=${email}&api_key=${process.env.HUNTER_IO_API_KEY}`,
          { timeout: 5000 }
        );
        
        return {
          valid: response.data.data.result === 'deliverable',
          reason: response.data.data.result,
        };
      } catch (error) {
        logger.warn('Hunter.io validation failed:', error);
      }
    }

    return { valid: true };
  }

  extractDomainFromEmail(email: string): string {
    return email.split('@')[1] || '';
  }

  isBusinessEmail(email: string): boolean {
    const personalDomains = [
      'gmail.com',
      'yahoo.com',
      'hotmail.com',
      'outlook.com',
      'aol.com',
      'icloud.com',
    ];
    const domain = this.extractDomainFromEmail(email);
    return !personalDomains.includes(domain.toLowerCase());
  }
}

