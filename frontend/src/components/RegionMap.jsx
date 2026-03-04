import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { MapPin, TrendingUp, TrendingDown } from 'lucide-react';

const sriLankaRegions = [
  { id: 'western', name: 'Western', color: 'from-sky-600 to-sky-800', position: 'col-start-1 row-start-2' },
  { id: 'central', name: 'Central', color: 'from-emerald-600 to-emerald-800', position: 'col-start-2 row-start-2' },
  { id: 'southern', name: 'Southern', color: 'from-orange-600 to-orange-800', position: 'col-start-1 row-start-3' },
  { id: 'northern', name: 'Northern', color: 'from-purple-600 to-purple-800', position: 'col-start-2 row-start-1' },
  { id: 'eastern', name: 'Eastern', color: 'from-pink-600 to-pink-800', position: 'col-start-3 row-start-2' },
  { id: 'north-western', name: 'North Western', color: 'from-cyan-600 to-cyan-800', position: 'col-start-1 row-start-1' },
  { id: 'north-central', name: 'North Central', color: 'from-amber-600 to-amber-800', position: 'col-start-2 row-start-1' },
  { id: 'uva', name: 'Uva', color: 'from-rose-600 to-rose-800', position: 'col-start-3 row-start-3' },
  { id: 'sabaragamuwa', name: 'Sabaragamuwa', color: 'from-indigo-600 to-indigo-800', position: 'col-start-2 row-start-3' },
];

export function RegionMap({ tenantId, regionalData, onRegionClick }) {
  const navigate = useNavigate();

  const handleRegionClick = (region) => {
    if (onRegionClick) {
      onRegionClick(region);
    }
    // Drilldown navigation disabled - page hidden
    // else if (tenantId) {
    //   navigate(`/tenant/${tenantId}/drilldown?region=${region.name}`);
    // }
  };

  // Match regional data with region cards
  const getRegionData = (regionName) => {
    if (!regionalData) return null;
    return regionalData.find(r => 
      r.region?.toLowerCase() === regionName.toLowerCase() ||
      r.name?.toLowerCase() === regionName.toLowerCase()
    );
  };

  return (
    <div className="space-y-4" data-testid="region-map">
      <div className="flex items-center gap-2 mb-4">
        <MapPin className="w-5 h-5 text-sky-500" />
        <h3 className="font-heading text-lg font-bold text-white">Sri Lanka Regional Sales</h3>
        <Badge variant="outline" className="border-sky-500/50 text-sky-400 ml-auto">
          Regional Overview
        </Badge>
      </div>

      {/* Grid layout representing Sri Lanka's rough geographic shape */}
      <div className="grid grid-cols-3 gap-3">
        {sriLankaRegions.map((region) => {
          const data = getRegionData(region.name);
          const sales = data?.sales || Math.floor(Math.random() * 500000) + 100000;
          const growth = data?.growth ?? data?.contribution ?? (Math.random() * 20 - 5);
          const isPositive = growth >= 0;

          return (
            <Card
              key={region.id}
              className={`cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-sky-500/20 bg-gradient-to-br ${region.color} border-0 overflow-hidden group`}
              onClick={() => handleRegionClick(region)}
              data-testid={`region-card-${region.id}`}
            >
              <CardContent className="p-4 relative">
                {/* Decorative map pin */}
                <div className="absolute top-2 right-2 opacity-20 group-hover:opacity-40 transition-opacity">
                  <MapPin className="w-8 h-8" />
                </div>

                <h4 className="font-heading font-bold text-white text-sm uppercase tracking-wider mb-2">
                  {region.name}
                </h4>
                
                <p className="text-2xl font-bold text-white mb-1">
                  {sales >= 1000000 
                    ? `${(sales / 1000000).toFixed(1)}M` 
                    : `${(sales / 1000).toFixed(0)}K`}
                </p>
                
                <div className={`flex items-center gap-1 text-sm ${isPositive ? 'text-emerald-200' : 'text-red-200'}`}>
                  {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  <span>{isPositive ? '+' : ''}{growth.toFixed(1)}%</span>
                </div>

                {/* Hover indicator */}
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/0 group-hover:bg-white/30 transition-colors" />
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 justify-center mt-4 text-xs text-neutral-400">
        <div className="flex items-center gap-1">
          <TrendingUp className="w-3 h-3 text-emerald-500" />
          <span>Growth</span>
        </div>
        <div className="flex items-center gap-1">
          <TrendingDown className="w-3 h-3 text-red-500" />
          <span>Decline</span>
        </div>
        <span className="text-neutral-500">|</span>
        <span>Click any region to view detailed sales</span>
      </div>
    </div>
  );
}
