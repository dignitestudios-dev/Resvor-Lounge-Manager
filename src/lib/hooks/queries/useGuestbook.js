
import { useQuery } from "@tanstack/react-query";
import axios from "../../../axios";

const fetchGuestbook = async ({
  page = 1,
  search = "",
  startDate = "",
  endDate = "",
  limit = 10,
  sort = "newest",
}) => {
  const params = { page, limit, scope: "manager", sort: sort || "newest" };

  if (search.trim()) params.search = search.trim();
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const { data } = await axios.get("/guestbook", { params });

  return {
    data: data?.data || [],
    pagination: data?.pagination || null,
  };
};

const fetchALLGuestbook = async ({
  page = 1,
  search = "",
  startDate = "",
  endDate = "",
  limit = 10,
  sort = "newest",
}) => {
  const params = { page, limit, scope: "all", sort: sort || "newest" };

  if (search.trim()) params.search = search.trim();
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const { data } = await axios.get("/guestbook", { params });

  return {
    data: data?.data || [],
    pagination: data?.pagination || null,
  };
};

export const useGetGuestbook = ({
  page = 1,
  search = "",
  startDate = "",
  endDate = "",
  limit = 10,
  sort = "newest",
} = {}) => {
  return useQuery({
    queryKey: ["guestbook-manager", page, search, startDate, endDate, limit, sort],
    queryFn: () =>
      fetchGuestbook({ page, search, startDate, endDate, limit, sort }),
    keepPreviousData: true,
  });
};

export const useGetAllGuestbook = ({
  page = 1,
  search = "",
  startDate = "",
  endDate = "",
  limit = 10,
  sort = "newest",
} = {}) => {
  return useQuery({
    queryKey: ["guestbook-all", page, search, startDate, endDate, limit, sort],
    queryFn: () =>
      fetchALLGuestbook({ page, search, startDate, endDate, limit, sort }),
    keepPreviousData: true,
  });
};

export const fetchGuestById = async (id) => {
  if (!id) return null;
  const { data } = await axios.get(`/guestbook/${id}`);
  return data?.data || data;
};

export const useGetGuestById = (id) => {
  return useQuery({
    queryKey: ["guestbook-detail", id],
    queryFn: () => fetchGuestById(id),
    enabled: Boolean(id),
  });
};
