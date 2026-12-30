import axios, { type CreateAxiosDefaults } from 'axios'

const options: CreateAxiosDefaults = {
	headers: { Accept: 'application/json' },
	withCredentials: true,
}

export const axiosClassic = axios.create(options)

export const axiosWithAuth = axios.create(options)
