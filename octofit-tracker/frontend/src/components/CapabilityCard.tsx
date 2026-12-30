import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Props = {
  title: string;
  description: string;
  path: string;
  responseKey: string;
  emptyText: string;
};

type ApiItem = Record<string, unknown>;

function isApiItem(value: unknown): value is ApiItem {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function formatValue(value: unknown): string {
  if (Array.isArray(value)) return value.map(formatValue).join(', ');
  if (value && typeof value === 'object') return JSON.stringify(value);
  if (value === null || value === undefined) return '—';
  return String(value);
}

export function CapabilityCard({ title, description, path, responseKey, emptyText }: Props) {
  const [items, setItems] = useState<ApiItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setItems([]);

    getJson<Record<string, unknown>>(path)
      .then((response) => {
        const values = response[responseKey];
        if (!Array.isArray(values) || !values.every(isApiItem)) throw new Error('Unexpected API response');
        if (active) setItems(values);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unknown API error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [path, responseKey]);

  return <section className="card h-100"><div className="card-body"><h2 className="h4">{title}</h2><p>{description}</p>
    {loading && <p role="status">Loading {title.toLowerCase()}...</p>}
    {!loading && error && <p role="alert">Unable to load {title.toLowerCase()}: {error}</p>}
    {!loading && !error && items.length === 0 && <p>{emptyText}</p>}
    {!loading && !error && items.length > 0 && <ul>{items.map((item, index) => <li key={index}>{Object.values(item).map(formatValue).join(' · ')}</li>)}</ul>}
  </div></section>;
}
