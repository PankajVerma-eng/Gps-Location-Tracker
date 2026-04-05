import { Injectable } from '@angular/core';
import * as L from 'leaflet';

@Injectable({
  providedIn: 'root'
})
export class MapService {

  constructor() {
  }

  async initMap(element: HTMLElement, center: {lat: number, lng: number}, zoom: number = 12): Promise<L.Map> {
    const map = L.map(element, {
      center: [center.lat, center.lng],
      zoom: zoom,
      zoomControl: false
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(map);

    return map;
  }

  createMarker(map: L.Map, position: {lat: number, lng: number}, title: string): L.Marker {
    const icon = L.divIcon({
      className: 'moving-marker-icon', // Container class
      html: '<div class="custom-marker-circle"></div>',
      iconSize: [20, 20],
      iconAnchor: [10, 10], // Center the icon
      popupAnchor: [0, -10],
      tooltipAnchor: [10, 0]
    });

    const marker = L.marker([position.lat, position.lng], { 
      icon: icon 
    }).addTo(map);
    
    if (title) {
        marker.bindTooltip(title, { permanent: false, direction: 'top' });
    }
    
    return marker;
  }
}
