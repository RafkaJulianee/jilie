<?php

namespace Database\Seeders;

use App\Models\City;
use App\Models\Country;
use App\Models\Province;
use Illuminate\Database\Seeder;

class RegionSeeder extends Seeder
{
    public function run(): void
    {
        $catalog = [
            [
                'code' => 'ID',
                'name' => 'Indonesia',
                'provinces' => [
                    [
                        'code' => 'ID-JK',
                        'name' => 'DKI Jakarta',
                        'cities' => [
                            ['type' => 'kota', 'name' => 'Jakarta Pusat'],
                            ['type' => 'kota', 'name' => 'Jakarta Selatan'],
                            ['type' => 'kota', 'name' => 'Jakarta Barat'],
                            ['type' => 'kota', 'name' => 'Jakarta Timur'],
                            ['type' => 'kota', 'name' => 'Jakarta Utara'],
                            ['type' => 'kabupaten', 'name' => 'Kepulauan Seribu'],
                        ],
                    ],
                    [
                        'code' => 'ID-JB',
                        'name' => 'Jawa Barat',
                        'cities' => [
                            ['type' => 'kota', 'name' => 'Bandung'],
                            ['type' => 'kabupaten', 'name' => 'Bandung'],
                            ['type' => 'kota', 'name' => 'Bekasi'],
                            ['type' => 'kabupaten', 'name' => 'Bekasi'],
                            ['type' => 'kota', 'name' => 'Bogor'],
                            ['type' => 'kabupaten', 'name' => 'Bogor'],
                            ['type' => 'kota', 'name' => 'Depok'],
                            ['type' => 'kota', 'name' => 'Cimahi'],
                            ['type' => 'kota', 'name' => 'Cirebon'],
                            ['type' => 'kota', 'name' => 'Tasikmalaya'],
                        ],
                    ],
                    [
                        'code' => 'ID-BT',
                        'name' => 'Banten',
                        'cities' => [
                            ['type' => 'kota', 'name' => 'Tangerang'],
                            ['type' => 'kota', 'name' => 'Tangerang Selatan'],
                            ['type' => 'kabupaten', 'name' => 'Tangerang'],
                            ['type' => 'kota', 'name' => 'Serang'],
                            ['type' => 'kota', 'name' => 'Cilegon'],
                        ],
                    ],
                    [
                        'code' => 'ID-JT',
                        'name' => 'Jawa Tengah',
                        'cities' => [
                            ['type' => 'kota', 'name' => 'Semarang'],
                            ['type' => 'kota', 'name' => 'Surakarta'],
                            ['type' => 'kota', 'name' => 'Magelang'],
                            ['type' => 'kota', 'name' => 'Pekalongan'],
                            ['type' => 'kabupaten', 'name' => 'Banyumas'],
                            ['type' => 'kabupaten', 'name' => 'Klaten'],
                        ],
                    ],
                    [
                        'code' => 'ID-YO',
                        'name' => 'DI Yogyakarta',
                        'cities' => [
                            ['type' => 'kota', 'name' => 'Yogyakarta'],
                            ['type' => 'kabupaten', 'name' => 'Sleman'],
                            ['type' => 'kabupaten', 'name' => 'Bantul'],
                            ['type' => 'kabupaten', 'name' => 'Kulon Progo'],
                            ['type' => 'kabupaten', 'name' => 'Gunungkidul'],
                        ],
                    ],
                    [
                        'code' => 'ID-JI',
                        'name' => 'Jawa Timur',
                        'cities' => [
                            ['type' => 'kota', 'name' => 'Surabaya'],
                            ['type' => 'kota', 'name' => 'Malang'],
                            ['type' => 'kabupaten', 'name' => 'Sidoarjo'],
                            ['type' => 'kabupaten', 'name' => 'Gresik'],
                            ['type' => 'kota', 'name' => 'Kediri'],
                            ['type' => 'kabupaten', 'name' => 'Banyuwangi'],
                        ],
                    ],
                    [
                        'code' => 'ID-BA',
                        'name' => 'Bali',
                        'cities' => [
                            ['type' => 'kota', 'name' => 'Denpasar'],
                            ['type' => 'kabupaten', 'name' => 'Badung'],
                            ['type' => 'kabupaten', 'name' => 'Gianyar'],
                            ['type' => 'kabupaten', 'name' => 'Tabanan'],
                            ['type' => 'kabupaten', 'name' => 'Buleleng'],
                        ],
                    ],
                    [
                        'code' => 'ID-SU',
                        'name' => 'Sumatera Utara',
                        'cities' => [
                            ['type' => 'kota', 'name' => 'Medan'],
                            ['type' => 'kota', 'name' => 'Binjai'],
                            ['type' => 'kabupaten', 'name' => 'Deli Serdang'],
                            ['type' => 'kota', 'name' => 'Pematangsiantar'],
                        ],
                    ],
                    [
                        'code' => 'ID-SB',
                        'name' => 'Sumatera Barat',
                        'cities' => [
                            ['type' => 'kota', 'name' => 'Padang'],
                            ['type' => 'kota', 'name' => 'Bukittinggi'],
                            ['type' => 'kota', 'name' => 'Payakumbuh'],
                        ],
                    ],
                    [
                        'code' => 'ID-SS',
                        'name' => 'Sumatera Selatan',
                        'cities' => [
                            ['type' => 'kota', 'name' => 'Palembang'],
                            ['type' => 'kota', 'name' => 'Prabumulih'],
                            ['type' => 'kota', 'name' => 'Lubuklinggau'],
                        ],
                    ],
                    [
                        'code' => 'ID-SN',
                        'name' => 'Sulawesi Selatan',
                        'cities' => [
                            ['type' => 'kota', 'name' => 'Makassar'],
                            ['type' => 'kabupaten', 'name' => 'Gowa'],
                            ['type' => 'kota', 'name' => 'Parepare'],
                        ],
                    ],
                    [
                        'code' => 'ID-KI',
                        'name' => 'Kalimantan Timur',
                        'cities' => [
                            ['type' => 'kota', 'name' => 'Balikpapan'],
                            ['type' => 'kota', 'name' => 'Samarinda'],
                            ['type' => 'kota', 'name' => 'Bontang'],
                        ],
                    ],
                    [
                        'code' => 'ID-KR',
                        'name' => 'Kepulauan Riau',
                        'cities' => [
                            ['type' => 'kota', 'name' => 'Batam'],
                            ['type' => 'kota', 'name' => 'Tanjungpinang'],
                            ['type' => 'kabupaten', 'name' => 'Bintan'],
                        ],
                    ],
                ],
            ],
            [
                'code' => 'MY',
                'name' => 'Malaysia',
                'provinces' => [
                    [
                        'code' => 'MY-14',
                        'name' => 'Kuala Lumpur',
                        'cities' => [
                            ['type' => 'city', 'name' => 'Kuala Lumpur'],
                        ],
                    ],
                    [
                        'code' => 'MY-10',
                        'name' => 'Selangor',
                        'cities' => [
                            ['type' => 'city', 'name' => 'Petaling Jaya'],
                            ['type' => 'city', 'name' => 'Shah Alam'],
                            ['type' => 'city', 'name' => 'Subang Jaya'],
                        ],
                    ],
                    [
                        'code' => 'MY-07',
                        'name' => 'Penang',
                        'cities' => [
                            ['type' => 'city', 'name' => 'George Town'],
                            ['type' => 'city', 'name' => 'Butterworth'],
                        ],
                    ],
                ],
            ],
            [
                'code' => 'SG',
                'name' => 'Singapore',
                'provinces' => [
                    [
                        'code' => 'SG-01',
                        'name' => 'Central Region',
                        'cities' => [
                            ['type' => 'city', 'name' => 'Singapore'],
                        ],
                    ],
                    [
                        'code' => 'SG-02',
                        'name' => 'East Region',
                        'cities' => [
                            ['type' => 'city', 'name' => 'Tampines'],
                            ['type' => 'city', 'name' => 'Bedok'],
                        ],
                    ],
                ],
            ],
            [
                'code' => 'JP',
                'name' => 'Japan',
                'provinces' => [
                    [
                        'code' => 'JP-13',
                        'name' => 'Tokyo',
                        'cities' => [
                            ['type' => 'city', 'name' => 'Shibuya'],
                            ['type' => 'city', 'name' => 'Shinjuku'],
                            ['type' => 'city', 'name' => 'Minato'],
                        ],
                    ],
                    [
                        'code' => 'JP-27',
                        'name' => 'Osaka',
                        'cities' => [
                            ['type' => 'city', 'name' => 'Osaka'],
                            ['type' => 'city', 'name' => 'Sakai'],
                        ],
                    ],
                ],
            ],
            [
                'code' => 'KR',
                'name' => 'South Korea',
                'provinces' => [
                    [
                        'code' => 'KR-11',
                        'name' => 'Seoul',
                        'cities' => [
                            ['type' => 'city', 'name' => 'Gangnam'],
                            ['type' => 'city', 'name' => 'Mapo'],
                        ],
                    ],
                    [
                        'code' => 'KR-26',
                        'name' => 'Busan',
                        'cities' => [
                            ['type' => 'city', 'name' => 'Busan'],
                        ],
                    ],
                ],
            ],
            [
                'code' => 'US',
                'name' => 'United States',
                'provinces' => [
                    [
                        'code' => 'US-CA',
                        'name' => 'California',
                        'cities' => [
                            ['type' => 'city', 'name' => 'San Francisco'],
                            ['type' => 'city', 'name' => 'Los Angeles'],
                            ['type' => 'city', 'name' => 'San Diego'],
                        ],
                    ],
                    [
                        'code' => 'US-NY',
                        'name' => 'New York',
                        'cities' => [
                            ['type' => 'city', 'name' => 'New York City'],
                            ['type' => 'city', 'name' => 'Buffalo'],
                        ],
                    ],
                ],
            ],
            [
                'code' => 'AU',
                'name' => 'Australia',
                'provinces' => [
                    [
                        'code' => 'AU-NSW',
                        'name' => 'New South Wales',
                        'cities' => [
                            ['type' => 'city', 'name' => 'Sydney'],
                        ],
                    ],
                    [
                        'code' => 'AU-VIC',
                        'name' => 'Victoria',
                        'cities' => [
                            ['type' => 'city', 'name' => 'Melbourne'],
                        ],
                    ],
                ],
            ],
            [
                'code' => 'GB',
                'name' => 'United Kingdom',
                'provinces' => [
                    [
                        'code' => 'GB-ENG',
                        'name' => 'England',
                        'cities' => [
                            ['type' => 'city', 'name' => 'London'],
                            ['type' => 'city', 'name' => 'Manchester'],
                        ],
                    ],
                ],
            ],
        ];

        foreach ($catalog as $countryData) {
            $country = Country::firstOrCreate(
                ['code' => $countryData['code']],
                ['name' => $countryData['name'], 'is_active' => true]
            );

            foreach ($countryData['provinces'] as $provinceData) {
                $province = Province::firstOrCreate(
                    ['country_id' => $country->id, 'name' => $provinceData['name']],
                    ['code' => $provinceData['code'] ?? null, 'is_active' => true]
                );

                foreach ($provinceData['cities'] as $cityData) {
                    $label = match ($cityData['type']) {
                        'kota' => 'Kota '.$cityData['name'],
                        'kabupaten' => 'Kabupaten '.$cityData['name'],
                        default => $cityData['name'],
                    };

                    City::firstOrCreate(
                        ['province_id' => $province->id, 'name' => $label],
                        ['type' => $cityData['type'], 'is_active' => true]
                    );
                }
            }
        }
    }
}
