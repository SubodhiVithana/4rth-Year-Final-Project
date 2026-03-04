import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactECharts from 'echarts-for-react';
import * as echarts from 'echarts';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { MapPin, TrendingUp, TrendingDown, Maximize2, Minimize2 } from 'lucide-react';

// Sri Lanka GeoJSON (simplified boundaries)
const sriLankaGeoJSON = {
  "type": "FeatureCollection",
  "features": [
    { "type": "Feature", "properties": { "name": "Western" }, "geometry": { "type": "Polygon", "coordinates": [[[79.83, 7.21], [80.18, 7.21], [80.18, 6.75], [79.83, 6.75], [79.83, 7.21]]] }},
    { "type": "Feature", "properties": { "name": "Central" }, "geometry": { "type": "Polygon", "coordinates": [[[80.18, 7.65], [80.95, 7.65], [80.95, 7.0], [80.18, 7.0], [80.18, 7.65]]] }},
    { "type": "Feature", "properties": { "name": "Southern" }, "geometry": { "type": "Polygon", "coordinates": [[[80.0, 6.75], [80.85, 6.75], [80.85, 5.92], [80.0, 5.92], [80.0, 6.75]]] }},
    { "type": "Feature", "properties": { "name": "Northern" }, "geometry": { "type": "Polygon", "coordinates": [[[79.7, 9.85], [80.45, 9.85], [80.45, 8.85], [79.7, 8.85], [79.7, 9.85]]] }},
    { "type": "Feature", "properties": { "name": "Eastern" }, "geometry": { "type": "Polygon", "coordinates": [[[80.95, 8.85], [81.88, 8.85], [81.88, 7.0], [80.95, 7.0], [80.95, 8.85]]] }},
    { "type": "Feature", "properties": { "name": "North Western" }, "geometry": { "type": "Polygon", "coordinates": [[[79.7, 8.35], [80.45, 8.35], [80.45, 7.21], [79.7, 7.21], [79.7, 8.35]]] }},
    { "type": "Feature", "properties": { "name": "North Central" }, "geometry": { "type": "Polygon", "coordinates": [[[80.0, 8.85], [80.95, 8.85], [80.95, 7.65], [80.0, 7.65], [80.0, 8.85]]] }},
    { "type": "Feature", "properties": { "name": "Uva" }, "geometry": { "type": "Polygon", "coordinates": [[[80.85, 7.35], [81.45, 7.35], [81.45, 6.55], [80.85, 6.55], [80.85, 7.35]]] }},
    { "type": "Feature", "properties": { "name": "Sabaragamuwa" }, "geometry": { "type": "Polygon", "coordinates": [[[80.18, 7.0], [80.85, 7.0], [80.85, 6.35], [80.18, 6.35], [80.18, 7.0]]] }}
  ]
};

// Register the map
echarts.registerMap('SriLanka', sriLankaGeoJSON);

export function GeoMapSriLanka({ tenantId, regionalData, onRegionClick, height = 400 }) {
  const navigate = useNavigate();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const chartRef = useRef(null);

  // Process regional data for the map
  const getMapData = () => {
    const defaultData = [
      { name: 'Western', value: 450000, growth: 12.5 },
      { name: 'Central', value: 320000, growth: 8.2 },
      { name: 'Southern', value: 280000, growth: 15.3 },
      { name: 'Northern', value: 150000, growth: -2.1 },
      { name: 'Eastern', value: 180000, growth: 6.8 },
      { name: 'North Western', value: 220000, growth: 9.5 },
      { name: 'North Central', value: 160000, growth: 4.2 },
      { name: 'Uva', value: 120000, growth: -1.5 },
      { name: 'Sabaragamuwa', value: 190000, growth: 7.8 }
    ];

    if (regionalData && regionalData.length > 0) {
      return defaultData.map(d => {
        const match = regionalData.find(r => 
          r.region?.toLowerCase() === d.name.toLowerCase() ||
          r.name?.toLowerCase() === d.name.toLowerCase()
        );
        return match ? { ...d, value: match.sales || d.value, growth: match.growth ?? match.contribution ?? d.growth } : d;
      });
    }
    return defaultData;
  };

  const mapData = getMapData();
  const maxValue = Math.max(...mapData.map(d => d.value));
  const minValue = Math.min(...mapData.map(d => d.value));

  const handleMapClick = (params) => {
    if (params.name) {
      if (onRegionClick) {
        onRegionClick({ name: params.name });
      }
      // Drilldown navigation disabled - page hidden
      // else if (tenantId) {
      //   navigate(`/tenant/${tenantId}/drilldown?region=${params.name}`);
      // }
    }
  };

  const option = {
    backgroundColor: 'transparent',
    title: {
      text: 'Sri Lanka Regional Sales',
      subtext: 'Hover over regions to see sales data',
      left: 'center',
      textStyle: { color: '#fff', fontFamily: 'Barlow Condensed', fontSize: 18, fontWeight: 'bold' },
      subtextStyle: { color: '#a1a1aa', fontSize: 12 }
    },
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(23, 23, 23, 0.95)',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      textStyle: { color: '#fff' },
      formatter: (params) => {
        const data = mapData.find(d => d.name === params.name);
        if (data) {
          const growthColor = data.growth >= 0 ? '#22c55e' : '#ef4444';
          const growthIcon = data.growth >= 0 ? '↑' : '↓';
          return `
            <div style="padding: 8px;">
              <div style="font-weight: bold; font-size: 14px; margin-bottom: 8px;">${params.name}</div>
              <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                <span style="color: #a1a1aa;">Sales:</span>
                <span style="font-weight: bold;">LKR ${(data.value / 1000).toFixed(0)}K</span>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span style="color: #a1a1aa;">Growth:</span>
                <span style="color: ${growthColor}; font-weight: bold;">${growthIcon} ${Math.abs(data.growth).toFixed(1)}%</span>
              </div>
            </div>
          `;
        }
        return params.name;
      }
    },
    visualMap: {
      min: minValue,
      max: maxValue,
      text: ['High', 'Low'],
      realtime: false,
      calculable: true,
      inRange: {
        color: ['#1e3a5f', '#2563eb', '#0ea5e9', '#06b6d4', '#22d3ee']
      },
      textStyle: { color: '#a1a1aa' },
      left: 'left',
      top: 'bottom',
      orient: 'horizontal'
    },
    series: [
      {
        name: 'Sales',
        type: 'map',
        map: 'SriLanka',
        roam: true,
        zoom: 1.2,
        center: [80.7, 7.8],
        label: {
          show: true,
          color: '#fff',
          fontSize: 10,
          fontWeight: 'bold',
          formatter: (params) => {
            const words = params.name.split(' ');
            return words.length > 1 ? words[0] : params.name;
          }
        },
        itemStyle: {
          areaColor: '#1e3a5f',
          borderColor: '#0ea5e9',
          borderWidth: 2
        },
        emphasis: {
          label: { show: true, color: '#fff', fontSize: 12, fontWeight: 'bold' },
          itemStyle: {
            areaColor: '#2563eb',
            borderColor: '#22d3ee',
            borderWidth: 3,
            shadowBlur: 25,
            shadowColor: 'rgba(14, 165, 233, 0.6)'
          }
        },
        select: {
          label: { show: true, color: '#fff' },
          itemStyle: { areaColor: '#0ea5e9' }
        },
        data: mapData
      }
    ]
  };

  return (
    <div className={`relative ${isFullscreen ? 'fixed inset-0 z-50 bg-neutral-950 p-4' : ''}`} data-testid="geo-map-sri-lanka">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <MapPin className="w-5 h-5 text-sky-500" />
          <span className="font-heading text-lg font-bold text-white">Geographic View</span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsFullscreen(!isFullscreen)}
          className="text-neutral-400 hover:text-white"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </Button>
      </div>

      <ReactECharts
        ref={chartRef}
        option={option}
        style={{ height: isFullscreen ? 'calc(100vh - 100px)' : height }}
        onEvents={{ click: handleMapClick }}
      />

      {/* Legend */}
      <div className="flex flex-wrap gap-4 justify-center mt-4 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-sm bg-gradient-to-r from-[#1e3a5f] to-[#22d3ee]" />
          <span className="text-neutral-400">Sales Volume (Low → High)</span>
        </div>
        <span className="text-neutral-600">|</span>
        <div className="flex items-center gap-1">
          <TrendingUp className="w-3 h-3 text-emerald-500" />
          <span className="text-neutral-400">Growing</span>
        </div>
        <div className="flex items-center gap-1">
          <TrendingDown className="w-3 h-3 text-red-500" />
          <span className="text-neutral-400">Declining</span>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-2 mt-4">
        {mapData.slice(0, 3).map((region, i) => (
          <div 
            key={region.name}
            className="p-2 bg-neutral-800/50 rounded-sm cursor-pointer hover:bg-neutral-700/50 transition-colors"
            onClick={() => handleMapClick({ name: region.name })}
          >
            <p className="text-neutral-400 text-xs truncate">{region.name}</p>
            <p className="text-white font-bold text-sm">LKR {(region.value / 1000).toFixed(0)}K</p>
            <p className={`text-xs ${region.growth >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
              {region.growth >= 0 ? '+' : ''}{region.growth.toFixed(1)}%
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
