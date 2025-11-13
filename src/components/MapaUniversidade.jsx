import React, { useEffect, useRef } from 'react';
import 'ol/ol.css';
import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import OSM from 'ol/source/OSM';
import { fromLonLat } from 'ol/proj';
import GeoJSON from 'ol/format/GeoJSON';
import { Style, Fill, Stroke, Circle as CircleStyle, Icon } from 'ol/style';
import Feature from 'ol/Feature';
import Point from 'ol/geom/Point';
import { isEmpty } from 'ol/extent';

const MapaUniversidade = () => {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);

  useEffect(() => {
    if (mapInstance.current) return;


    const mapa = new Map({
      target: mapRef.current,
      layers: [
        new TileLayer({
          source: new OSM(),
        }),
      ],
      view: new View({
        center: fromLonLat([-50.959112, -17.792104]), 
        zoom: 18,
      }),
    });

    mapInstance.current = mapa;


    const overpassQuery = `
      [out:json][timeout:25];
      (
        node(around:500, -17.792104, -50.959112)["name"~"Rio Verde" i];
        way(around:500, -17.792104, -50.959112)["name"~"Rio Verde" i];
        node(around:500, -17.792104, -50.959112)["amenity"="university"];
        way(around:500, -17.792104, -50.959112)["amenity"="university"];
      );
      out body;
      >;
      out skel qt;
    `;

    fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ data: overpassQuery }),
    })
      .then((res) => res.json())
      .then((data) => {
        console.log('Dados do Overpass:', data);

        const format = new GeoJSON();
        const features = format.readFeatures(data, {
          featureProjection: 'EPSG:3857',
        });

        if (features.length === 0) {
          console.warn('Nenhum dado encontrado.');
          return;
        }

        const vectorSource = new VectorSource({ features });
        const vectorLayer = new VectorLayer({
          source: vectorSource,
          style: new Style({
            fill: new Fill({ color: 'rgba(255, 0, 0, 0.3)' }),
            stroke: new Stroke({ color: '#ff0000', width: 3 }),
            image: new CircleStyle({
              radius: 8,
              fill: new Fill({ color: '#ff0000' }),
            }),
          }),
        });

        mapa.addLayer(vectorLayer);

        const extent = vectorSource.getExtent();
        if (extent && !isEmpty(extent)) {
          mapa.getView().fit(extent, {
            padding: [50, 50, 50, 50],
            maxZoom: 19,
          });
        }
      })
      .catch((err) => {
        console.error('Erro Overpass:', err);
      });


    const marcador = new Feature({
      geometry: new Point(fromLonLat([-50.959112, -17.792104])),
    });

    const marcadorLayer = new VectorLayer({
      source: new VectorSource({ features: [marcador] }),
      style: new Style({
        image: new Icon({
          src: 'https://openlayers.org/en/latest/examples/data/icon.png',
          scale: 0.8,
        }),
      }),
    });

    mapa.addLayer(marcadorLayer);

    return () => {
      if (mapInstance.current) {
        mapInstance.current.setTarget(null);
        mapInstance.current = null;
      }
    };
  }, []);

  return <div ref={mapRef} style={{ width: '100%', height: '100vh' }} />;
};

export default MapaUniversidade;