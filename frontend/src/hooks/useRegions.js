import { useEffect, useState } from 'react';
import { regionApi } from '../api/services';
import { extractApiError } from '../api/client';

export function useRegions(countryId, provinceId) {
  const [countries, setCountries] = useState([]);
  const [provinces, setProvinces] = useState([]);
  const [cities, setCities] = useState([]);
  const [loadingCountries, setLoadingCountries] = useState(true);
  const [loadingProvinces, setLoadingProvinces] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoadingCountries(true);
    regionApi
      .countries()
      .then((list) => {
        if (active) {
          setCountries(list);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Gagal memuat daftar negara.'));
      })
      .finally(() => {
        if (active) setLoadingCountries(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!countryId) {
      setProvinces([]);
      return undefined;
    }

    let active = true;
    setLoadingProvinces(true);
    regionApi
      .provinces(countryId)
      .then((list) => {
        if (active) {
          setProvinces(list);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Gagal memuat daftar provinsi.'));
      })
      .finally(() => {
        if (active) setLoadingProvinces(false);
      });

    return () => {
      active = false;
    };
  }, [countryId]);

  useEffect(() => {
    if (!provinceId) {
      setCities([]);
      return undefined;
    }

    let active = true;
    setLoadingCities(true);
    regionApi
      .cities(provinceId)
      .then((list) => {
        if (active) {
          setCities(list);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Gagal memuat daftar kabupaten/kota.'));
      })
      .finally(() => {
        if (active) setLoadingCities(false);
      });

    return () => {
      active = false;
    };
  }, [provinceId]);

  return {
    countries,
    provinces,
    cities,
    loadingCountries,
    loadingProvinces,
    loadingCities,
    error,
  };
}
