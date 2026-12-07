/**
 * Tipe data Modul 3 — Direktori Teknisi (DummyJSON Users).
 *
 * Catatan kejujuran data:
 *  - Sumber data adalah endpoint publik `https://dummyjson.com/users`.
 *  - DummyJSON Users BUKAN data teknisi ACare yang sebenarnya. Data ini hanya
 *    dipakai sebagai demonstrasi API call eksternal untuk praktikum Modul 3.
 *  - Field `company`/`jobTitle` berasal dari data demo DummyJSON, bukan
 *    spesialisasi teknisi ACare.
 */

/** Alamat pada respons DummyJSON `/users`. */
export interface DummyJsonAddress {
  address: string;
  city: string;
  state: string;
  stateCode: string;
  postalCode: string;
  country: string;
}

/** Perusahaan pada respons DummyJSON `/users`. */
export interface DummyJsonCompany {
  department: string;
  name: string;
  title: string;
  address?: DummyJsonAddress;
}

/**
 * Bentuk satu objek user pada respons DummyJSON.
 * Hanya field yang dipakai aplikasi yang dideklarasikan; field lain diabaikan.
 */
export interface DummyJsonUser {
  id: number;
  firstName: string;
  lastName: string;
  age: number;
  gender: string;
  email: string;
  phone: string;
  username: string;
  image: string;
  address: DummyJsonAddress;
  company: DummyJsonCompany;
}

/** Bentuk respons daftar user DummyJSON. */
export interface DummyJsonUsersResponse {
  users: DummyJsonUser[];
  total: number;
  skip: number;
  limit: number;
}

/**
 * Objek hasil pemetaan yang dipakai UI Direktori Teknisi.
 * Inilah "memasukkan response API ke dalam Object menggunakan Interface".
 */
export interface DirectoryTechnician {
  /** ID asli DummyJSON, diubah ke string agar konsisten dengan entitas ACare. */
  id: string;
  /** Nama lengkap hasil gabungan firstName + lastName. */
  name: string;
  email: string;
  phone: string;
  /** Kota dari objek address. */
  city: string;
  /** Negara dari objek address. */
  country: string;
  /** Nama perusahaan dari objek company (data demo). */
  company: string;
  /** Jabatan dari objek company (data demo). */
  jobTitle: string;
  /** URL avatar DummyJSON. */
  image: string;
  /** Penanda eksplisit bahwa data ini bukan teknisi ACare sungguhan. */
  source: 'DummyJSON Users';
}
